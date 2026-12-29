import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/202612290001_unverified_reports_do_not_change_serving.sql",
  "utf8",
);

describe("unverified public reports cannot change serving state", () => {
  it("removes report-driven listing changes while leaving report intake available", async () => {
    const db = new PGlite();
    try {
      await db.exec(`
        create role anon;
        create role authenticated;
        create table public.moderation_actions (
          bhandara_id integer not null,
          actor_id uuid,
          created_at timestamptz not null default now()
        );
        create schema private;
        create table public.bhandaras (
          id integer primary key,
          contributor_id uuid not null,
          confirmed_at timestamptz not null,
          serving_ended_at timestamptz
        );
        create table public.reports (
          id integer generated always as identity primary key,
          bhandara_id integer not null references public.bhandaras(id),
          reporter_email text not null,
          reason text not null,
          status text not null default 'open',
          created_at timestamptz not null default now()
        );
        insert into public.bhandaras(id, contributor_id, confirmed_at)
          values(1, '11111111-1111-4111-8111-111111111111', now());
        create function private.auto_publish_allowed(contributor uuid)
        returns boolean language sql stable security definer set search_path = ''
        as $$ select not exists (
          select 1 from public.reports r
          join public.bhandaras b on b.id = r.bhandara_id
          where b.contributor_id = contributor and r.status in ('open', 'reviewing')
        ) $$;
        create function private.evaluate_reports() returns trigger
        language plpgsql as $$
        begin
          update public.bhandaras
             set confirmed_at = null, serving_ended_at = now()
           where id = new.bhandara_id;
          return new;
        end $$;
        create trigger reports_evaluate after insert on public.reports
          for each row execute function private.evaluate_reports();
      `);

      await db.exec(migration);
      await db.exec(`
        insert into public.reports(bhandara_id, reporter_email, reason)
        values (1, 'self-entered@example.test', 'fake listing');
      `);

      const result = await db.query<{
        confirmed_at: string | null;
        serving_ended_at: string | null;
        auto_publish_allowed: boolean;
        trigger_exists: boolean;
        function_exists: boolean;
        report_count: number;
      }>(`
        select b.confirmed_at::text, b.serving_ended_at::text,
               private.auto_publish_allowed(b.contributor_id) as auto_publish_allowed,
               exists (
                 select 1 from pg_trigger t
                  where t.tgrelid = 'public.reports'::regclass
                    and t.tgname = 'reports_evaluate' and not t.tgisinternal
               ) as trigger_exists,
               to_regprocedure('private.evaluate_reports()') is not null as function_exists,
               (select count(*)::int from public.reports) as report_count
          from public.bhandaras b where b.id = 1
      `);

      expect(result.rows[0]).toMatchObject({
        confirmed_at: expect.any(String),
        serving_ended_at: null,
        auto_publish_allowed: true,
        trigger_exists: false,
        function_exists: false,
        report_count: 1,
      });
    } finally {
      await db.close();
    }
  });
});
