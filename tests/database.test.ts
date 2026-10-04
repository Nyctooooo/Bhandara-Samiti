import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, afterAll, describe, it, expect } from "vitest";
import { listingInput } from "./fixtures";
let db: PGlite;
const A = "11111111-1111-4111-8111-111111111111",
  B = "22222222-2222-4222-8222-222222222222",
  ADMIN = "33333333-3333-4333-8333-333333333333",
  MODERATOR = "66666666-6666-4666-8666-666666666666",
  PENDING = "44444444-4444-4444-8444-444444444444";
async function as<T = Record<string, unknown>>(
  role: string,
  user: string | null,
  sql: string,
  params: unknown[] = [],
  aal = "aal1",
  methods = user === ADMIN
    ? aal === "aal2"
      ? ["password", "totp"]
      : ["password"]
    : ["otp"],
) {
  await db.exec("begin");
  try {
    await db.exec(`set local role ${role}`);
    await db.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({
        sub: user,
        aal,
        session_id: user,
        amr: methods.map((method) => ({
          method,
          timestamp: Math.floor(Date.now() / 1000),
        })),
      }),
    ]);
    const r = await db.query<T>(sql, params);
    await db.exec("commit");
    return r.rows;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
async function draft(user = A, payload = listingInput) {
  const r = await as<{ id: string }>(
    "authenticated",
    user,
    "select public.save_bhandara($1::jsonb,null,null,$2::uuid) id",
    [JSON.stringify(payload), randomUUID()],
  );
  return r[0].id;
}
function regular(overrides: Partial<typeof listingInput> = {}) {
  return {
    ...listingInput,
    recurring: true,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    starts_at: null,
    ends_at: null,
    serving_start_time: "12:00",
    serving_end_time: "15:00",
    ...overrides,
  };
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(
    `create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),created_at timestamptz default now(),not_after timestamptz); create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]); grant usage on schema auth to anon,authenticated,service_role; create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid $$; create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;`,
  );
  for (const file of [
    "202609130001_core.sql",
    "202609130002_search_media.sql",
    "202609130003_storage.sql",
    "202609130004_auth_audit.sql",
    "202609130005_admin_sessions.sql",
    "202609130006_session_integrity.sql",
    "202609140007_admin_password.sql",
    "202609140008_release_hardening.sql",
    "202609140009_rpc_permissions.sql",
  ])
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  await db.query("insert into auth.users values($1),($2),($3),($4)", [
    A,
    B,
    ADMIN,
    PENDING,
  ]);
  await db.exec(
    "insert into auth.sessions(id,user_id) select id,id from auth.users",
  );
  await db.query("insert into private.admins(user_id) values($1)", [ADMIN]);
  await db.exec(readFileSync("supabase/migrations/202609150010_moderation_roles.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202609150011_evidence_lifecycle.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202609160012_moderator_applications.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20260926000515_allow_undated_recurring_and_secure_applications.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202609270001_text_minimum_cleanup.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202610020015_owner_rolling_mfa.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202610020016_moderation_active_queue.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202610020017_evidence_retention.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202610020018_atal_second_serving_window.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20261002103905_extend_save_bhandara_second_window.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202610030001_nullable_recurring_listing_details.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202610040001_public_listing_description_boundary.sql", "utf8"));
  await db.query("update private.admins set owner_workspace_activity_at=now() where user_id=$1", [ADMIN]);
  for (const user of [A, B, PENDING]) {
    await as(
      "authenticated",
      user,
      "select public.apply_contributor($1::jsonb)",
      [
        JSON.stringify({
          organization: "Test Community",
          phone: "+919876543210",
          motivation: "We serve a free lunch in our community.",
        }),
      ],
    );
  }
  for (const user of [A, B])
    await as(
      "authenticated",
      ADMIN,
      "select public.set_contributor_status($1,'verified','Verified test contributor')",
      [user],
      "aal2",
    );
});
afterAll(async () => {
  await db?.close();
});
describe("Database grants, RLS and atomic workflow", () => {
  it("projects imported audit text out of the anonymous view and search while staff keeps the raw description", async () => {
    const description = [
      "Workbook record: REL01",
      "Serving: 12:00–15:00",
      "Recurrence: Sunday and Wednesday",
      "Price (INR): 0",
      "Evidence type: Official page",
      "Evidence date/freshness: 2026-10-01",
      "Unverified fields/limitations: Vendor not confirmed",
      "Source locator: Programme page 2",
      "Web checked on: 2026-10-01",
      "Source URLs: https://example.test/private-source",
    ].join("\n");
    const id = await draft(A, { ...listingInput, title: "Privacy boundary meal", description });
    await as("service_role", null, "update public.bhandaras set status='approved' where id=$1", [id]);
    const [publicRow] = await as<{ description: string }>("anon", null,
      "select * from public.public_bhandaras where id=$1", [id]);
    const [searchRow] = await as<{ description: string }>("anon", null,
      "select * from public.search_bhandaras(query=>'privacy boundary') where id=$1", [id]);
    const intended = "Serving: 12:00–15:00\nRecurrence: Sunday and Wednesday\nPrice (INR): 0";
    expect(publicRow.description).toBe(intended);
    expect(searchRow.description).toBe(intended);
    for (const label of ["Workbook record:", "Evidence type:", "Evidence date/freshness:",
      "Unverified fields/limitations:", "Source locator:", "Web checked on:", "Source URLs:"]) {
      expect(JSON.stringify(publicRow)).not.toContain(label);
      expect(JSON.stringify(searchRow)).not.toContain(label);
    }
    expect(JSON.stringify(publicRow)).not.toContain("https://example.test/private-source");
    await expect(as("anon", null, "select description from public.bhandaras where id=$1", [id])).rejects.toThrow();
    await expect(as("anon", null, "select private.public_listing_description($1)", [description])).rejects.toThrow();
    const [staffRow] = await as<{ description: string }>("authenticated", ADMIN,
      "select description from public.bhandaras where id=$1", [id], "aal2");
    expect(staffRow.description).toBe(description);
    const normalId = await draft(A, { ...listingInput, title: "Normal public description meal" });
    await as("service_role", null, "update public.bhandaras set status='approved' where id=$1", [normalId]);
    const [normal] = await as<{ description: string }>("anon", null,
      "select description from public.public_bhandaras where id=$1", [normalId]);
    expect(normal.description).toBe(listingInput.description);
  });
  it("accepts one-character required text and rejects blank text after migration 014", async () => {
    const short = { ...listingInput, title: "A", description: "A", organizer: "A", venue: "A", address: "A", locality: "A", city: "A", state: "A", food: "A", access_info: "A" };
    const id = await draft(A, short);
    expect(id).toMatch(/^[0-9a-f-]{36}$/i);
    await expect(draft(A, { ...short, title: " " })).rejects.toThrow();
    const contributor = randomUUID();
    await db.query("insert into auth.users(id) values($1)", [contributor]);
    await as("service_role", null, "insert into public.contributors(id,organization,motivation,phone) values($1,'A','A','+919876543210')", [contributor]);
    await as("service_role", null, "insert into public.contact_messages(name,email,subject,message) values('A','a@example.test','A','A')");
    await expect(as("service_role", null, "insert into public.contact_messages(name,email,subject,message) values(' ','a@example.test','A','A')")).rejects.toThrow();
    await as("service_role", null, "insert into public.reports(bhandara_id,reporter_name,reporter_email,reason,details) values($1,'A','a@example.test','other','A')", [id]);
    await as("service_role", null, "select public.submit_moderator_application($1::jsonb)", [JSON.stringify({ full_name: "A", email: "one-character@example.test", city_area: "A", about: "A", motivation: "A", management_help: "A", weekly_availability: "1-2", languages: "A", experience: "", additional_info: "", acknowledged_private_information: true, acknowledged_confidentiality: true, acknowledged_revocation: true, acknowledgement_version: "2026-09-16" })]);
    await db.exec("delete from private.rate_limits");
  });
  it("normalizes legacy recurring writes while keeping the old public schedule readable", async () => {
    const [{ today, tomorrow, weekday }] = (await db.query<{ today: string; tomorrow: string; weekday: number }>(
      "select (now() at time zone 'Asia/Kolkata')::date::text today, ((now() at time zone 'Asia/Kolkata')::date + 1)::text tomorrow, extract(dow from now() at time zone 'Asia/Kolkata')::int weekday",
    )).rows;
    const legacy = {
      ...listingInput,
      recurring: true,
      weekdays: [weekday],
      starts_at: `${today}T00:00:00+05:30`,
      ends_at: `${tomorrow}T00:00:00+05:30`,
    };
    delete (legacy as Record<string, unknown>).serving_start_time;
    delete (legacy as Record<string, unknown>).serving_end_time;
    delete (legacy as Record<string, unknown>).recurrence_starts_on;
    delete (legacy as Record<string, unknown>).recurrence_ends_on;
    const id = await draft(A, legacy);
    const [stored] = (await db.query<{
      starts_at: string | null; ends_at: string | null; serving_start_time: string;
      serving_end_time: string; recurrence_starts_on: string; recurrence_ends_on: string | null;
    }>("select starts_at,ends_at,serving_start_time::text,serving_end_time::text,recurrence_starts_on::text,recurrence_ends_on::text from public.bhandaras where id=$1", [id])).rows;
    expect(stored).toEqual({
      starts_at: null, ends_at: null, serving_start_time: "00:00:00",
      serving_end_time: "00:00:00", recurrence_starts_on: today, recurrence_ends_on: null,
    });
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'approved','','')", [id], "aal2");
    await as("service_role", null, "update public.bhandaras set confirmed_at=now() where id=$1", [id]);
    const [visible] = await as<{ starts_at: string; ends_at: string }>(
      "anon", null, "select starts_at,ends_at from public.public_bhandaras where id=$1", [id],
    );
    expect(Date.parse(visible.starts_at)).toBeLessThan(Date.parse(visible.ends_at));
    for (const args of ["timing=>'now'", "timing=>'today'", "on_date=>$2"]) {
      const rows = await as("anon", null, `select id from public.search_bhandaras(${args}) where id=$1`,
        args.startsWith("on_date") ? [id, today] : [id]);
      expect(rows).toHaveLength(1);
    }
    await db.exec("delete from private.rate_limits");
  });
  it("allows recurring dates to be unknown while one-time events still require both dates", async () => {
    const recurring = regular();
    const [{ id }] = await as<{ id: string }>(
      "authenticated",
      A,
      "select public.save_bhandara($1::jsonb,null,null,$2::uuid) id",
      [JSON.stringify(recurring), randomUUID()],
    );
    const [saved] = await as<{ starts_at: string | null; ends_at: string | null; serving_start_time: string; serving_end_time: string }>(
      "authenticated",
      A,
      "select starts_at,ends_at,serving_start_time::text,serving_end_time::text from public.bhandaras where id=$1",
      [id],
    );
    expect(saved).toEqual({ starts_at: null, ends_at: null, serving_start_time: "12:00:00", serving_end_time: "15:00:00" });
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'approved','','')", [id], "aal2");
    expect(await as("anon", null, "select id from public.search_bhandaras(on_date=>'2030-09-17') where id=$1", [id])).toHaveLength(1);
    await expect(
      as("authenticated", A, "select public.save_bhandara($1::jsonb,null,null,$2::uuid)", [
        JSON.stringify({ ...listingInput, starts_at: null, ends_at: null }),
        randomUUID(),
      ]),
    ).rejects.toThrow();
    for (const missing of ["starts_at", "ends_at"] as const)
      await expect(draft(A, { ...listingInput, [missing]: null })).rejects.toThrow();
  });
  it("accepts unknown recurring details but still rejects incomplete time pairs and invalid PINs", async () => {
    const unknown = await draft(A, regular({
      postal_code: null,
      weekdays: [],
      serving_start_time: null,
      serving_end_time: null,
    }));
    const [stored] = (await db.query<{ postal_code: string | null; weekdays: number[]; serving_start_time: string | null; serving_end_time: string | null }>(
      "select postal_code,weekdays,serving_start_time::text,serving_end_time::text from public.bhandaras where id=$1",
      [unknown],
    )).rows;
    expect(stored).toEqual({ postal_code: null, weekdays: [], serving_start_time: null, serving_end_time: null });
    await expect(draft(A, regular({ postal_code: "not-a-pin" }))).rejects.toThrow();
    for (const missing of ["serving_start_time", "serving_end_time"] as const)
      await expect(draft(A, regular({ [missing]: null }))).rejects.toThrow();
    await expect(draft(A, { ...regular(), serving_start_time_2: "18:00", serving_end_time_2: null })).rejects.toThrow();
    const dual = await draft(A, { ...regular(), serving_start_time_2: "18:00", serving_end_time_2: "21:00" });
    expect((await db.query<{ serving_start_time_2: string; serving_end_time_2: string }>(
      "select serving_start_time_2::text,serving_end_time_2::text from public.bhandaras where id=$1", [dual],
    )).rows[0]).toEqual({ serving_start_time_2: "18:00:00", serving_end_time_2: "21:00:00" });
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [unknown]);
    await as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'approved','','')", [unknown], "aal2");
    const [visible] = await as<{ postal_code: string | null; starts_at: string | null }>(
      "anon", null, "select postal_code,starts_at from public.public_bhandaras where id=$1", [unknown],
    );
    expect(visible).toEqual({ postal_code: null, starts_at: null });
    expect(await as("anon", null, "select id from public.search_bhandaras(timing=>'now') where id=$1", [unknown])).toEqual([]);
    expect(await as("anon", null, "select id from public.search_bhandaras(timing=>'today') where id=$1", [unknown])).toEqual([]);
    await db.exec("delete from private.rate_limits");
  });
  it("validates independent recurrence date bounds", async () => {
    await expect(draft(A, regular({ recurrence_starts_on: "2030-10-01", recurrence_ends_on: "2030-09-30" }))).rejects.toThrow();

    const startOnly = await draft(A, regular({ recurrence_starts_on: "2030-09-16" }));
    const endOnly = await draft(A, regular({ recurrence_ends_on: "2030-09-30" }));
    for (const id of [startOnly, endOnly]) {
      await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
      await as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'approved','','')", [id], "aal2");
    }
    async function onDate(id: string, date: string) {
      return as("anon", null, "select id from public.search_bhandaras(on_date=>$1) where id=$2", [date, id]);
    }
    expect(await onDate(startOnly, "2030-09-15")).toHaveLength(0);
    expect(await onDate(startOnly, "2030-09-17")).toHaveLength(1);
    expect(await onDate(endOnly, "2030-09-29")).toHaveLength(1);
    expect(await onDate(endOnly, "2030-10-01")).toHaveLength(0);
    await db.exec("delete from private.rate_limits");
  });
  it("finds undated recurring service NOW and respects TODAY weekday and bounds", async () => {
    const [{ today, weekday }] = await db.query<{ today: string; weekday: number }>(
      "select (now() at time zone 'Asia/Kolkata')::date::text today, extract(dow from now() at time zone 'Asia/Kolkata')::int weekday",
    ).then((result) => result.rows);
    const [{ tomorrow }] = await db.query<{ tomorrow: string }>(
      "select ((now() at time zone 'Asia/Kolkata')::date + 1)::text tomorrow",
    ).then((result) => result.rows);
    expect(weekday).toBeGreaterThanOrEqual(0);
    const id = await draft(A, regular({ serving_start_time: "00:00", serving_end_time: "00:00", weekdays: [weekday] }));
    const future = await draft(A, regular({ recurrence_starts_on: tomorrow, weekdays: [weekday] }));
    const otherDay = await draft(A, regular({ weekdays: [(weekday + 1) % 7] }));
    for (const listingId of [id, future, otherDay]) {
      await as("authenticated", A, "select public.submit_bhandara($1,1)", [listingId]);
      await as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'approved','','')", [listingId], "aal2");
    }
    await as("service_role", null, "update public.bhandaras set confirmed_at=now() where id=$1", [id]);
    expect(await as("anon", null, "select id from public.search_bhandaras(timing=>'now') where id=$1", [id])).toHaveLength(1);
    expect(await as("anon", null, "select id from public.search_bhandaras(timing=>'today') where id=$1", [id])).toHaveLength(1);
    expect(await as("anon", null, "select id from public.search_bhandaras(timing=>'today') where id=$1", [future])).toHaveLength(0);
    expect(await as("anon", null, "select id from public.search_bhandaras(timing=>'today') where id=$1", [otherDay])).toHaveLength(0);
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await db.exec("delete from private.rate_limits");
  });
  it("requires password AND TOTP claims, not merely an admin UUID and AAL2", async () => {
    for (const methods of [
      ["otp", "totp"],
      ["password", "phone"],
      ["password"],
      ["totp"],
      [],
    ]) {
      const [{ access }] = await as<{
        access: { admin: boolean; adminEligible: boolean };
      }>(
        "authenticated",
        ADMIN,
        "select public.my_access() access",
        [],
        "aal2",
        methods,
      );
      expect(access.adminEligible).toBe(true);
      expect(access.admin).toBe(false);
      await expect(
        as(
          "authenticated",
          ADMIN,
          "select public.set_submissions(false)",
          [],
          "aal2",
          methods,
        ),
      ).rejects.toThrow();
      await expect(
        as(
          "authenticated",
          ADMIN,
          "select public.admin_delivery_summary()",
          [],
          "aal2",
          methods,
        ),
      ).rejects.toThrow();
    }
  });
  it("only a fully verified admin can read aggregate deliveries or audit MFA completion", async () => {
    await expect(
      as(
        "authenticated",
        A,
        "select public.admin_delivery_summary()",
        [],
        "aal2",
        ["password", "totp"],
      ),
    ).rejects.toThrow();
    await expect(
      as(
        "authenticated",
        ADMIN,
        "select public.record_auth_event('ADMIN_MFA_VERIFIED')",
      ),
    ).rejects.toThrow();
    await as(
      "authenticated",
      ADMIN,
      "select public.record_auth_event('ADMIN_PASSWORD_VERIFIED')",
    );
    await as(
      "authenticated",
      ADMIN,
      "select public.record_auth_event('ADMIN_MFA_VERIFIED')",
      [],
      "aal2",
    );
    const [{ summary }] = await as<{ summary: Record<string, number> }>(
      "authenticated",
      ADMIN,
      "select public.admin_delivery_summary() summary",
      [],
      "aal2",
    );
    expect(Object.keys(summary).sort()).toEqual([
      "delivered",
      "exhausted",
      "queued",
    ]);
  });
  it("admin access stops at twelve hours even when the JWT otherwise looks valid", async () => {
    await db.query(
      "update auth.sessions set created_at=now()-interval '13 hours' where id=$1",
      [ADMIN],
    );
    try {
      await expect(
        as(
          "authenticated",
          ADMIN,
          "select public.admin_delivery_summary()",
          [],
          "aal2",
        ),
      ).rejects.toThrow();
    } finally {
      await db.query("update auth.sessions set created_at=now() where id=$1", [
        ADMIN,
      ]);
    }
  });
  it("requires fresh owner TOTP after seven inactive days, then refreshes server-side activity", async () => {
    await db.query("update private.admins set owner_workspace_activity_at=now()-interval '6 days' where user_id=$1", [ADMIN]);
    const [recent] = await as<{ access: { admin: boolean } }>("authenticated", ADMIN, "select public.my_access() access", [], "aal2");
    expect(recent.access.admin).toBe(true);

    await db.query("update private.admins set owner_workspace_activity_at=now()-interval '7 days 1 second' where user_id=$1", [ADMIN]);
    const [stale] = await as<{ access: { admin: boolean; role: string } }>("authenticated", ADMIN, "select public.my_access() access", [], "aal2");
    expect(stale.access).toMatchObject({ admin: false, role: "owner" });

    await as("authenticated", ADMIN, "select public.record_auth_event('ADMIN_MFA_VERIFIED')", [], "aal2");
    const [reverified] = await as<{ access: { admin: boolean } }>("authenticated", ADMIN, "select public.my_access() access", [], "aal2");
    expect(reverified.access.admin).toBe(true);
  });
  it("throttles owner activity writes and leaves moderators independent of owner inactivity", async () => {
    await db.query("update private.admins set owner_workspace_activity_at=now()-interval '45 minutes' where user_id=$1", [ADMIN]);
    const before = (await db.query<{ owner_workspace_activity_at: string }>("select owner_workspace_activity_at from private.admins where user_id=$1", [ADMIN])).rows[0];
    expect((await as<{ touched: boolean }>("authenticated", ADMIN, "select public.touch_owner_workspace_activity() touched", [], "aal2"))[0].touched).toBe(true);
    const refreshed = (await db.query<{ owner_workspace_activity_at: string }>("select owner_workspace_activity_at from private.admins where user_id=$1", [ADMIN])).rows[0];
    expect(Date.parse(refreshed.owner_workspace_activity_at)).toBeGreaterThan(Date.parse(before.owner_workspace_activity_at));

    await db.query("update private.admins set owner_workspace_activity_at=now()-interval '10 minutes' where user_id=$1", [ADMIN]);
    const throttledBefore = (await db.query<{ owner_workspace_activity_at: string }>("select owner_workspace_activity_at from private.admins where user_id=$1", [ADMIN])).rows[0];
    expect((await as<{ touched: boolean }>("authenticated", ADMIN, "select public.touch_owner_workspace_activity() touched", [], "aal2"))[0].touched).toBe(true);
    const throttledAfter = (await db.query<{ owner_workspace_activity_at: string }>("select owner_workspace_activity_at from private.admins where user_id=$1", [ADMIN])).rows[0];
    expect(Date.parse(throttledAfter.owner_workspace_activity_at)).toBe(Date.parse(throttledBefore.owner_workspace_activity_at));

    await db.query("insert into auth.users(id) values($1)", [MODERATOR]);
    await db.query("insert into auth.sessions(id,user_id) values($1,$1)", [MODERATOR]);
    await db.query("insert into private.admins(user_id) values($1)", [MODERATOR]);
    const [moderator] = await as<{ access: { admin: boolean; moderator: boolean; role: string } }>("authenticated", MODERATOR, "select public.my_access() access", [], "aal2", ["password", "totp"]);
    expect(moderator.access).toMatchObject({ admin: false, moderator: true, role: "moderator" });
  });
  it("rejects expired owner activity, lost AAL2, revoked role, and invalid sessions", async () => {
    await db.query("update private.admins set owner_workspace_activity_at=now()-interval '8 days' where user_id=$1", [ADMIN]);
    expect((await as<{ access: { admin: boolean } }>("authenticated", ADMIN, "select public.my_access() access", [], "aal2"))[0].access.admin).toBe(false);
    expect((await as<{ touched: boolean }>("authenticated", ADMIN, "select public.touch_owner_workspace_activity() touched", [], "aal2"))[0].touched).toBe(false);
    expect((await as<{ access: { admin: boolean } }>("authenticated", ADMIN, "select public.my_access() access", [], "aal1"))[0].access.admin).toBe(false);

    await db.query("update private.admins set owner_workspace_activity_at=now() where user_id=$1", [ADMIN]);
    await db.query("update auth.sessions set not_after=now()-interval '1 second' where id=$1", [ADMIN]);
    const [expired] = await as<{ access: { admin: boolean; sessionActive: boolean } }>("authenticated", ADMIN, "select public.my_access() access", [], "aal2");
    expect(expired.access).toMatchObject({ admin: false, sessionActive: false });
    await db.query("update auth.sessions set not_after=null where id=$1", [ADMIN]);
    await db.query("update private.admins set active=false where user_id=$1", [ADMIN]);
    const [revoked] = await as<{ access: { admin: boolean; adminEligible: boolean } }>("authenticated", ADMIN, "select public.my_access() access", [], "aal2");
    expect(revoked.access).toMatchObject({ admin: false, adminEligible: false });
    await db.query("update private.admins set active=true where user_id=$1", [ADMIN]);
    await db.query("update private.admins set role='moderator' where user_id=$1", [ADMIN]);
    const [demoted] = await as<{ access: { admin: boolean; moderator: boolean; role: string } }>("authenticated", ADMIN, "select public.my_access() access", [], "aal2", ["password", "totp"]);
    expect(demoted.access).toMatchObject({ admin: false, moderator: true, role: "moderator" });
    await db.query("update private.admins set role='owner' where user_id=$1", [ADMIN]);
  });
  it("shows terminal decisions for one hour using moderation action time, not listing updates", async () => {
    const id = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'rejected','Location could not be confirmed','')", [id], "aal2");
    await as("service_role", null, "update public.moderation_actions set created_at=now()-interval '30 minutes' where bhandara_id=$1", [id]);
    await as("service_role", null, "update public.bhandaras set updated_at=now()-interval '2 hours' where id=$1", [id]);
    expect((await as("authenticated", ADMIN, "select id from public.moderation_recent_terminal_queue()", [], "aal2")).some((row) => row.id === id)).toBe(true);

    await as("service_role", null, "update public.moderation_actions set created_at=now()-interval '61 minutes' where bhandara_id=$1", [id]);
    await as("service_role", null, "update public.bhandaras set updated_at=now() where id=$1", [id]);
    expect((await as("authenticated", ADMIN, "select id from public.moderation_recent_terminal_queue()", [], "aal2")).some((row) => row.id === id)).toBe(false);
    expect(await as("authenticated", ADMIN, "select * from public.moderation_history($1)", [id], "aal2")).toHaveLength(1);
  });
  it("serving confirmation is limited to a real current session and ends correctly", async () => {
    const future = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [
      future,
    ]);
    await as(
      "authenticated",
      ADMIN,
      "select public.moderate_bhandara($1,2,'approved','','')",
      [future],
      "aal2",
    );
    await expect(
      as("authenticated", A, "select public.confirm_serving($1,false)", [
        future,
      ]),
    ).rejects.toThrow("no current serving session");
    const now = Date.now();
    const id = await draft(A, {
      ...listingInput,
      starts_at: new Date(now - 600000).toISOString(),
      ends_at: new Date(now + 3600000).toISOString(),
    });
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as(
      "authenticated",
      ADMIN,
      "select public.moderate_bhandara($1,2,'approved','','')",
      [id],
      "aal2",
    );
    await as("authenticated", A, "select public.confirm_serving($1,false)", [
      id,
    ]);
    expect(
      (
        await as(
          "anon",
          null,
          "select id from public.search_bhandaras(timing=>'now') where id=$1",
          [id],
        )
      ).length,
    ).toBe(1);
    await as("authenticated", A, "select public.confirm_serving($1,true)", [
      id,
    ]);
    expect(
      await as(
        "anon",
        null,
        "select id from public.search_bhandaras(timing=>'now') where id=$1",
        [id],
      ),
    ).toHaveLength(0);
  });
  it("anonymous cannot read contributor records", async () => {
    await expect(
      as("anon", null, "select * from public.contributors"),
    ).rejects.toThrow(/permission denied/);
  });
  it("keeps moderator applications private and approval separate from access", async () => {
    const payload = {
      full_name: "Community Volunteer",
      email: "volunteer@example.test",
      city_area: "Dwarka",
      about: "I help coordinate a local community kitchen and its volunteers.",
      motivation: "I want to help Bhandara Samiti keep information accurate and useful.",
      management_help: "I can review submissions carefully and coordinate follow-ups.",
      weekly_availability: "3-5",
      languages: "Hindi, English",
      experience: "Community event coordination.",
      additional_info: "Available on weekday evenings.",
      acknowledged_private_information: true,
      acknowledged_confidentiality: true,
      acknowledged_revocation: true,
      acknowledgement_version: "2026-09-16",
    };
    await expect(as("anon", null, "select public.submit_moderator_application($1::jsonb)", [JSON.stringify(payload)])).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", A, "select public.submit_moderator_application($1::jsonb)", [JSON.stringify(payload)])).rejects.toThrow(/permission denied/);
    await as("service_role", null, "select public.submit_moderator_application($1::jsonb)", [JSON.stringify(payload)]);
    await expect(
      as("anon", null, "select id from public.moderator_applications"),
    ).rejects.toThrow(/permission denied/);
    expect(await as("authenticated", A, "select id from public.moderator_applications")).toHaveLength(0);
    const [{ id }] = await as<{ id: string }>(
      "authenticated",
      ADMIN,
      "select id from public.moderator_applications",
      [],
      "aal2",
      ["password", "totp"],
    );
    await as(
      "authenticated",
      ADMIN,
      "select public.review_moderator_application($1,'APPROVED','Reviewed by the owner')",
      [id],
      "aal2",
      ["password", "totp"],
    );
    const [{ status, owner_note }] = await as<{ status: string; owner_note: string }>(
      "authenticated",
      ADMIN,
      "select status,owner_note from public.moderator_applications where id=$1",
      [id],
      "aal2",
      ["password", "totp"],
    );
    expect({ status, owner_note }).toEqual({ status: "APPROVED", owner_note: "Reviewed by the owner" });
    const [{ access }] = await as<{ access: { role: string; moderator: boolean } }>(
      "authenticated",
      A,
      "select public.my_access() access",
    );
    expect(access.moderator).toBe(false);
    expect(access.role).toBe(null);
  });
  it("unverified contributor cannot create listings", async () => {
    await expect(draft(PENDING)).rejects.toThrow();
  });
  it("restricts the hardened save RPC to authenticated callers", async () => {
    const signature = "public.save_bhandara(jsonb,uuid,integer,uuid)";
    const privileges = (
      await db.query<{
        public_execute: boolean;
        anon_execute: boolean;
        authenticated_execute: boolean;
        service_execute: boolean;
      }>(
        `select
          has_function_privilege('public', $1, 'EXECUTE') public_execute,
          has_function_privilege('anon', $1, 'EXECUTE') anon_execute,
          has_function_privilege('authenticated', $1, 'EXECUTE') authenticated_execute,
          has_function_privilege('service_role', $1, 'EXECUTE') service_execute`,
        [signature],
      )
    ).rows[0];
    expect(privileges).toEqual({
      public_execute: false,
      anon_execute: false,
      authenticated_execute: true,
      service_execute: true,
    });
    await expect(
      as(
        "anon",
        null,
        "select public.save_bhandara($1::jsonb,null,null,$2::uuid)",
        [JSON.stringify(listingInput), randomUUID()],
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(draft()).resolves.toBeDefined();
  });
  it("owner can save a draft and strangers cannot see it", async () => {
    const id = await draft();
    expect(
      (
        await as(
          "authenticated",
          A,
          "select id from public.bhandaras where id=$1",
          [id],
        )
      ).length,
    ).toBe(1);
    expect(
      await as(
        "authenticated",
        B,
        "select id from public.bhandaras where id=$1",
        [id],
      ),
    ).toHaveLength(0);
    expect(
      await as(
        "anon",
        null,
        "select id from public.public_bhandaras where id=$1",
        [id],
      ),
    ).toHaveLength(0);
  });
  it("prevents duplicate creates while allowing separate request ids", async () => {
    const requestId = randomUUID();
    const payload = JSON.stringify(listingInput);
    const first = await as<{ id: string }>(
      "authenticated",
      A,
      "select public.save_bhandara($1::jsonb,null,null,$2::uuid) id",
      [payload, requestId],
    );
    const retry = await as<{ id: string }>(
      "authenticated",
      A,
      "select public.save_bhandara($1::jsonb,null,null,$2::uuid) id",
      [payload, requestId],
    );
    const separate = await as<{ id: string }>(
      "authenticated",
      A,
      "select public.save_bhandara($1::jsonb,null,null,$2::uuid) id",
      [payload, randomUUID()],
    );
    expect(retry[0].id).toBe(first[0].id);
    expect(separate[0].id).not.toBe(first[0].id);
    expect(
      await as(
        "authenticated",
        A,
        "select id from public.bhandaras where id in ($1,$2)",
        [first[0].id, separate[0].id],
      ),
    ).toHaveLength(2);
  });
  it("coalesces concurrent creates and rolls back failed reservations", async () => {
    const requestId = randomUUID();
    const payload = JSON.stringify(listingInput);
    const [first, second] = await Promise.all([
      as<{ id: string }>(
        "authenticated",
        A,
        "select public.save_bhandara($1::jsonb,null,null,$2::uuid) id",
        [payload, requestId],
      ),
      as<{ id: string }>(
        "authenticated",
        A,
        "select public.save_bhandara($1::jsonb,null,null,$2::uuid) id",
        [payload, requestId],
      ),
    ]);
    expect(first[0].id).toBe(second[0].id);
    const created = await db.query<{ count: string }>(
      "select count(*)::text count from public.bhandaras where id=$1",
      [first[0].id],
    );
    expect(created.rows[0].count).toBe("1");
    const reservation = await db.query<{ listing_id: string | null }>(
      "select listing_id from private.command_idempotency where user_id=$1 and request_id=$2",
      [A, requestId],
    );
    expect(reservation.rows).toHaveLength(1);
    expect(reservation.rows[0].listing_id).toBe(first[0].id);

    const failedRequestId = randomUUID();
    await expect(
      as("authenticated", A, "select public.save_bhandara($1::jsonb,null,null,$2::uuid)", [
        JSON.stringify({ ...listingInput, title: "     " }),
        failedRequestId,
      ]),
    ).rejects.toThrow();
    const rolledBackReservation = await db.query(
      "select listing_id from private.command_idempotency where user_id=$1 and request_id=$2",
      [A, failedRequestId],
    );
    expect(rolledBackReservation.rows).toHaveLength(0);
    const recovered = await as<{ id: string }>(
      "authenticated",
      A,
      "select public.save_bhandara($1::jsonb,null,null,$2::uuid) id",
      [payload, failedRequestId],
    );
    const failedReservation = await db.query<{ listing_id: string | null }>(
      "select listing_id from private.command_idempotency where user_id=$1 and request_id=$2",
      [A, failedRequestId],
    );
    expect(recovered[0].id).toBe(failedReservation.rows[0].listing_id);
    expect(failedReservation.rows[0].listing_id).not.toBeNull();
  });
  it("enforces hardening validation and the new RPC signature", async () => {
    await expect(
      as("authenticated", A, "select public.save_bhandara($1::jsonb)", [
        JSON.stringify(listingInput),
      ]),
    ).rejects.toThrow();
    await expect(
      as("authenticated", A, "select public.apply_contributor($1::jsonb)", [
        JSON.stringify({
          organization: "   ",
          motivation: "A valid motivation that is long enough.",
          phone: "-------",
        }),
      ]),
    ).rejects.toThrow();
    await expect(
      as("authenticated", A, "select public.save_bhandara($1::jsonb,null,null,$2::uuid)", [
        JSON.stringify({ ...listingInput, title: "     " }),
        randomUUID(),
      ]),
    ).rejects.toThrow();
  });
  it("does not return a recurring listing before its first service date", async () => {
    const id = await draft(A, regular({
      serving_start_time: "12:30",
      serving_end_time: "14:30",
      recurrence_starts_on: "2030-09-13",
      weekdays: [5],
    }));
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as(
      "authenticated",
      ADMIN,
      "select public.moderate_bhandara($1,2,'approved','','')",
      [id],
      "aal2",
    );
    expect(
      await as(
        "anon",
        null,
        "select id from public.search_bhandaras(on_date=>'2029-09-14') where id=$1",
        [id],
      ),
    ).toHaveLength(0);
    expect(
      await as(
        "anon",
        null,
        "select id from public.search_bhandaras(on_date=>'2030-09-20') where id=$1",
        [id],
      ),
    ).toHaveLength(1);
  });
  it("denies forged privileged fields at SQL boundary", async () => {
    for (const key of [
      "status",
      "approved_by",
      "contributor_id",
      "version",
      "replaces_id",
    ])
      await expect(
        draft(A, { ...listingInput, [key]: "forged" }),
      ).rejects.toThrow("Unexpected fields");
  });
  it("denies editing another contributor’s listing", async () => {
    const id = await draft();
    await expect(
      as("authenticated", B, "select public.save_bhandara($1::jsonb,$2,1,NULL::uuid)", [
        JSON.stringify(listingInput),
        id,
      ]),
    ).rejects.toThrow();
  });
  it("enforces version conflicts and pending immutability", async () => {
    const id = await draft();
    await as(
      "authenticated",
      A,
      "select public.save_bhandara($1::jsonb,$2,1,NULL::uuid)",
      [
        JSON.stringify({ ...listingInput, title: "Updated community lunch" }),
        id,
      ],
    );
    await expect(
      as("authenticated", A, "select public.submit_bhandara($1,1)", [id]),
    ).rejects.toThrow();
    await as("authenticated", A, "select public.submit_bhandara($1,2)", [id]);
    await expect(
      as("authenticated", A, "select public.save_bhandara($1::jsonb,$2,3,NULL::uuid)", [
        JSON.stringify(listingInput),
        id,
      ]),
    ).rejects.toThrow();
  });
  it("contributors and admins without MFA cannot publish", async () => {
    const id = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    for (const [user, aal] of [
      [A, "aal2"],
      [ADMIN, "aal1"],
    ])
      await expect(
        as(
          "authenticated",
          user,
          "select public.moderate_bhandara($1,2,'approved','','')",
          [id],
          aal,
        ),
      ).rejects.toThrow();
  });
  it("publishes only after MFA review and keeps private fields out of public view", async () => {
    const id = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as(
      "authenticated",
      ADMIN,
      "select public.moderate_bhandara($1,2,'approved','','Private admin information')",
      [id],
      "aal2",
    );
    const row = (
      await as(
        "anon",
        null,
        "select * from public.public_bhandaras where id=$1",
        [id],
      )
    )[0];
    expect(row.title).toBe(listingInput.title);
    for (const key of [
      "contributor_id",
      "approved_by",
      "feedback",
      "private_note",
      "version",
    ])
      expect(row).not.toHaveProperty(key);
    expect(
      await as("authenticated", A, "select * from public.moderation_actions"),
    ).toHaveLength(0);
    await expect(
      as(
        "authenticated",
        ADMIN,
        "select public.moderate_bhandara($1,2,'approved','','')",
        [id],
        "aal2",
      ),
    ).rejects.toThrow();
  });
  it("revision preserves the approved record until replacement approval", async () => {
    const id = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as(
      "authenticated",
      ADMIN,
      "select public.moderate_bhandara($1,2,'approved','','')",
      [id],
      "aal2",
    );
    const [{ revision }] = await as<{ revision: string }>(
      "authenticated",
      A,
      "select public.revise_bhandara($1) revision",
      [id],
    );
    expect(
      await as(
        "anon",
        null,
        "select id from public.public_bhandaras where id=$1",
        [id],
      ),
    ).toHaveLength(1);
    expect(
      await as(
        "anon",
        null,
        "select id from public.public_bhandaras where id=$1",
        [revision],
      ),
    ).toHaveLength(0);
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [
      revision,
    ]);
    await as(
      "authenticated",
      ADMIN,
      "select public.moderate_bhandara($1,2,'approved','','')",
      [revision],
      "aal2",
    );
    expect(
      await as(
        "anon",
        null,
        "select id from public.public_bhandaras where id=$1",
        [id],
      ),
    ).toHaveLength(0);
  });
  it("search applies filters before pagination", async () => {
    const rows = await as(
      "anon",
      null,
      "select * from public.search_bhandaras(query=>'community',area=>'nsut-main')",
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.campus === "nsut-main")).toBe(true);
    expect(
      await as(
        "anon",
        null,
        "select * from public.search_bhandaras(query=>''' OR 1=1 --')",
      ),
    ).toHaveLength(0);
    await expect(
      as("anon", null, "select * from public.search_bhandaras(page_number=>0)"),
    ).rejects.toThrow();
  });
  it("report ingress requires server role and approved listing", async () => {
    const id = await draft();
    const payload = {
      bhandara_id: id,
      reporter_name: "Test Visitor",
      reporter_email: "visitor@example.test",
      reason: "incorrect location",
      details: "The entrance is on the other side.",
    };
    await expect(
      as("anon", null, "select public.accept_public_message('report',$1)", [
        JSON.stringify(payload),
      ]),
    ).rejects.toThrow();
    await expect(
      as(
        "service_role",
        null,
        "select public.accept_public_message('report',$1)",
        [JSON.stringify(payload)],
      ),
    ).rejects.toThrow("Listing not available");
  });
  it("distributed rate limits count independently by key", async () => {
    expect(
      (
        await as<{ allowed: boolean }>(
          "service_role",
          null,
          "select public.consume_rate_limit('test',1,60) allowed",
        )
      )[0].allowed,
    ).toBe(true);
    expect(
      (
        await as<{ allowed: boolean }>(
          "service_role",
          null,
          "select public.consume_rate_limit('test',1,60) allowed",
        )
      )[0].allowed,
    ).toBe(false);
    expect(
      (
        await as<{ allowed: boolean }>(
          "service_role",
          null,
          "select public.consume_rate_limit('other',1,60) allowed",
        )
      )[0].allowed,
    ).toBe(true);
  });
  it("expired or revoked admin sessions lose access", async () => {
    await db.query(
      "update auth.sessions set not_after=now()-interval '1 second' where id=$1",
      [ADMIN],
    );
    expect(
      (
        await as<{ allowed: boolean }>(
          "authenticated",
          ADMIN,
          "select private.is_admin() allowed",
          [],
          "aal2",
        )
      )[0].allowed,
    ).toBe(false);
    await db.query("update auth.sessions set not_after=null where id=$1", [
      ADMIN,
    ]);
    await db.query("update private.admins set active=false where user_id=$1", [
      ADMIN,
    ]);
    expect(
      (
        await as<{ allowed: boolean }>(
          "authenticated",
          ADMIN,
          "select private.is_admin() allowed",
          [],
          "aal2",
        )
      )[0].allowed,
    ).toBe(false);
    await db.query("update private.admins set active=true where user_id=$1", [
      ADMIN,
    ]);
  });
  it("stores private contact messages and records resolution", async () => {
    await as(
      "service_role",
      null,
      "select public.accept_public_message('contact',$1)",
      [
        JSON.stringify({
          name: "Visitor",
          email: "visitor@example.test",
          subject: "Community meal enquiry",
          message: "Please help with our community meal.",
        }),
      ],
    );
    expect(
      await as("authenticated", A, "select * from public.contact_messages"),
    ).toHaveLength(0);
    const rows = await as<{ id: string }>(
      "authenticated",
      ADMIN,
      "select id from public.contact_messages",
      [],
      "aal2",
    );
    await as(
      "authenticated",
      ADMIN,
      "select public.manage_inbox('messages',$1,'resolved')",
      [rows[0].id],
      "aal2",
    );
    expect(
      (
        await as(
          "authenticated",
          ADMIN,
          "select status from public.contact_messages where id=$1",
          [rows[0].id],
          "aal2",
        )
      )[0].status,
    ).toBe("resolved");
  });
  it("notifications follow area preference and remain private", async () => {
    await as("authenticated", B, "select public.set_alerts('nsut-main',true)");
    const id = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as(
      "authenticated",
      ADMIN,
      "select public.moderate_bhandara($1,2,'approved','','')",
      [id],
      "aal2",
    );
    expect(
      (
        await as(
          "authenticated",
          B,
          "select * from public.notifications where bhandara_id=$1",
          [id],
        )
      ).length,
    ).toBe(1);
    expect(
      (
        await as(
          "authenticated",
          PENDING,
          "select * from public.notifications where bhandara_id=$1",
          [id],
        )
      ).length,
    ).toBe(0);
    await as("authenticated", B, "select public.read_notifications()");
    expect(
      (
        await as(
          "authenticated",
          B,
          "select read_at from public.notifications where bhandara_id=$1",
          [id],
        )
      )[0].read_at,
    ).not.toBeNull();
  });
  it("image registration enforces owner, workflow and image count", async () => {
    const id = await draft();
    await expect(
      as("service_role", null, "select public.register_image($1,$2,$3,$4)", [
        B,
        id,
        `${B}/${id}/x.webp`,
        "Meal photo",
      ]),
    ).rejects.toThrow();
    for (let i = 0; i < 5; i++)
      await as(
        "service_role",
        null,
        "select public.register_image($1,$2,$3,$4)",
        [A, id, `${A}/${id}/${i}.webp`, "Meal photo"],
      );
    await expect(
      as("service_role", null, "select public.register_image($1,$2,$3,$4)", [
        A,
        id,
        `${A}/${id}/6.webp`,
        "Meal photo",
      ]),
    ).rejects.toThrow("Maximum 5");
    expect(
      (
        await db.query<{ public: boolean }>(
          "select public from storage.buckets where id=$1",
          ["bhandara-media"],
        )
      ).rows[0].public,
    ).toBe(false);
  });
  it("push queue leases jobs and accepts only server execution", async () => {
    await expect(
      as("authenticated", A, "select public.claim_push_jobs()"),
    ).rejects.toThrow(/permission denied/);
    const jobs = (
      await as<{ jobs: unknown[] }>(
        "service_role",
        null,
        "select public.claim_push_jobs() jobs",
      )
    )[0].jobs;
    expect(jobs.length).toBeGreaterThan(0);
    expect(
      (
        await as<{ jobs: unknown[] }>(
          "service_role",
          null,
          "select public.claim_push_jobs() jobs",
        )
      )[0].jobs,
    ).toHaveLength(0);
  });
  it("private notes, contact messages and reports are invisible to contributors", async () => {
    for (const table of [
      "reports",
      "contact_messages",
      "moderation_actions",
      "audit_logs",
    ])
      expect(
        await as("authenticated", A, `select * from public.${table}`),
      ).toHaveLength(0);
  });
  for (const table of [
    "profiles",
    "contributors",
    "bhandaras",
    "bhandara_images",
    "reports",
    "contact_messages",
    "moderation_actions",
    "audit_logs",
    "alert_preferences",
    "notifications",
    "site_settings",
  ])
    for (const operation of ["insert", "update", "delete"])
      it(`denies direct ${operation.toUpperCase()} on ${table}`, async () => {
        const sql =
          operation === "insert"
            ? `insert into public.${table} default values`
            : operation === "update"
              ? `update public.${table} set ${table === "alert_preferences" ? "user_id=user_id" : "id=id"} where false`
              : `delete from public.${table} where false`;
        for (const [role, user, aal] of [
          ["anon", null, "aal1"],
          ["authenticated", A, "aal1"],
          ["authenticated", ADMIN, "aal2"],
        ] as const)
          await expect(as(role, user, sql, [], aal)).rejects.toThrow(
            /permission denied/,
          );
      });
});

describe("v1 staff, evidence and lifecycle acceptance", () => {
  const MOD = "55555555-5555-4555-8555-555555555555";
  const staff = (sql: string, params: unknown[] = []) => as("authenticated", MOD, sql, params, "aal2", ["password", "totp"]);
  beforeEach(async () => { await db.exec("delete from private.rate_limits"); });
  it("owner activates a moderator; moderator cannot escalate or manage owner settings", async () => {
    await db.query("insert into auth.users values($1)", [MOD]);
    await db.query("insert into auth.sessions(id,user_id) values($1,$1)", [MOD]);
    await as("authenticated", ADMIN, "select public.manage_moderator($1,true,'Reviewed volunteer account')", [MOD], "aal2");
    await as("authenticated", ADMIN, "select public.manage_moderator($1,true,'A')", [MOD], "aal2");
    await expect(as("authenticated", ADMIN, "select public.manage_moderator($1,true,'   ')", [MOD], "aal2")).rejects.toThrow();
    await expect(as("authenticated", ADMIN, "select public.manage_moderator($1,true,null)", [MOD], "aal2")).rejects.toThrow();
    const [row] = await staff("select public.my_access() access");
    expect(row.access).toMatchObject({ role: "moderator", admin: false, moderator: true });
    await expect(staff("select public.manage_moderator($1,true,'Attempt to elevate myself')", [MOD])).rejects.toThrow();
    await expect(staff("select public.manage_moderator($1,false,'Attempt to remove the owner')", [ADMIN])).rejects.toThrow();
    await expect(staff("select public.set_submissions(false)")).rejects.toThrow();
    await expect(staff("select public.list_moderators()")).rejects.toThrow();
    expect(await staff("select * from public.moderator_applications")).toEqual([]);
    const [passwordOnly] = await as("authenticated", MOD, "select public.my_access() access", [], "aal1", ["password"]);
    expect(passwordOnly.access).toMatchObject({ moderator: false });
  });
  it("keeps moderation explanations required only for rejection and changes", async () => {
    const id = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    const decide = (decision: string, feedback: string | null, version = 2) =>
      staff("select public.moderate_bhandara($1,$2,$3,$4,'')", [id, version, decision, feedback]);
    for (const feedback of [null, "", "   ", "X".repeat(2001)]) {
      await expect(decide("changes_requested", feedback)).rejects.toThrow();
      await expect(decide("rejected", feedback)).rejects.toThrow();
    }
    await expect(as("authenticated", A, "select public.moderate_bhandara($1,2,'changes_requested','A','')", [id])).rejects.toThrow();
    await expect(as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'changes_requested','A','')", [id])).rejects.toThrow();
    await decide("changes_requested", "A");
    await expect(decide("approved", "", 3)).rejects.toThrow("Listing changed");
    const history = await staff("select decision,feedback from public.moderation_history($1)", [id]);
    expect(history[0]).toMatchObject({ decision: "changes_requested", feedback: "A" });
    const rejected = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [rejected]);
    await as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'rejected','A','')", [rejected], "aal2");
    expect((await staff("select decision,feedback from public.moderation_history($1)", [rejected]))[0]).toMatchObject({ decision: "rejected", feedback: "A" });
    const approved = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [approved]);
    await staff("select public.moderate_bhandara($1,2,'approved','','')", [approved]);
    expect((await staff("select decision,feedback from public.moderation_history($1)", [approved]))[0]).toMatchObject({ decision: "approved", feedback: "" });
  });
  it("requires a nonblank contributor-status reason without changing staff access", async () => {
    for (const reason of [null, "", "   ", "X".repeat(2001)])
      await expect(staff("select public.set_contributor_status($1,'verified',$2)", [B, reason])).rejects.toThrow();
    await expect(as("authenticated", A, "select public.set_contributor_status($1,'verified','A')", [B])).rejects.toThrow();
    await expect(as("authenticated", MOD, "select public.set_contributor_status($1,'verified','A')", [B], "aal1", ["password"])).rejects.toThrow();
    await expect(staff("select public.set_contributor_status($1,'verified','A')", [ADMIN])).rejects.toThrow();
    await staff("select public.set_contributor_status($1,'verified','A')", [B]);
    expect((await db.query<{ feedback: string }>("select feedback from public.contributors where id=$1", [B])).rows[0].feedback).toBe("A");
    expect((await db.query("select id from public.notifications where user_id=$1 and title='Contributor status: verified'", [B])).rows.length).toBeGreaterThan(0);
  });
  it("keeps trust and verification reviews authorized, audited and nonblank", async () => {
    for (const reason of [null, "", "   ", "X".repeat(2001)])
      await expect(staff("select public.set_contributor_trust($1,'TRUSTED',$2)", [B, reason])).rejects.toThrow();
    await expect(as("authenticated", A, "select public.set_contributor_trust($1,'TRUSTED','A')", [B])).rejects.toThrow();
    await expect(staff("select public.set_contributor_trust($1,'TRUSTED','A')", [ADMIN])).rejects.toThrow();
    await staff("select public.set_contributor_trust($1,'TRUSTED','A')", [B]);
    expect((await db.query<{ trust: string; trust_reason: string }>("select trust,trust_reason from public.contributors where id=$1", [B])).rows[0]).toMatchObject({ trust: "TRUSTED", trust_reason: "A" });
    expect((await db.query("select id from public.audit_logs where resource_id=$1 and action='TRUST_REVIEW'", [B])).rows).toHaveLength(1);
    await as("authenticated", ADMIN, "select public.set_contributor_trust($1,'TRUSTED','A')", [B], "aal2");

    const regularId = await draft(A, regular());
    for (const reason of [null, "", "   ", "X".repeat(2001)])
      await expect(staff("select public.review_verification($1,'strong',$2)", [regularId, reason])).rejects.toThrow();
    await expect(as("authenticated", A, "select public.review_verification($1,'strong','A')", [regularId])).rejects.toThrow();
    await expect(as("authenticated", MOD, "select public.review_verification($1,'strong','A')", [regularId], "aal1", ["password"])).rejects.toThrow();
    const oneTimeId = await draft();
    await expect(staff("select public.review_verification($1,'strong','A')", [oneTimeId])).rejects.toThrow("Recurring listing required");
    await staff("select public.review_verification($1,'strong','A')", [regularId]);
    expect((await db.query<{ corroboration: string; verification_note: string }>("select corroboration,verification_note from public.bhandaras where id=$1", [regularId])).rows[0]).toMatchObject({ corroboration: "strong", verification_note: "A" });
    expect((await db.query<{ decision: string; private_note: string }>("select decision,private_note from public.moderation_actions where bhandara_id=$1", [regularId])).rows[0]).toMatchObject({ decision: "verification", private_note: "strong: A" });
    await as("authenticated", ADMIN, "select public.review_verification($1,'strong','A')", [regularId], "aal2");
  });
  it("keeps owner notes out of moderator history", async () => {
    const id = await draft();
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await as("authenticated", ADMIN, "select public.moderate_bhandara($1,2,'approved','','Owner-only note')", [id], "aal2");
    expect(await staff("select id,private_note from public.moderation_actions where bhandara_id=$1", [id])).toEqual([]);
    const history = await staff("select * from public.moderation_history($1)", [id]);
    expect(history).toHaveLength(1);
    expect(history[0]).not.toHaveProperty("private_note");
    await expect(as("anon", null, "select * from public.moderation_history($1)", [id])).rejects.toThrow();
    await expect(as("authenticated", A, "select * from public.moderation_history($1)", [id])).rejects.toThrow();
    const [owner] = await as<{ private_note: string }>("authenticated", ADMIN, "select private_note from public.moderation_actions where bhandara_id=$1", [id], "aal2");
    expect(owner.private_note).toBe("Owner-only note");
    await db.exec("delete from private.rate_limits");
  });
  it("preserves legitimate pending evidence and deletes recurring evidence only after staff approval", async () => {
    const id = await draft(A, regular());
    const evidenceId = randomUUID();
    await as("service_role", null, "select public.reserve_evidence($1,$2,$3)", [A,id,evidenceId]);
    await as("service_role", null, "select public.complete_evidence($1,$2,$3::jsonb,'[]'::jsonb)", [evidenceId,"a".repeat(64),JSON.stringify({ latitude:28.6,longitude:77.2,accuracy:20,timestamp:new Date().toISOString() })]);
    await db.query("update public.submission_evidence set created_at=now()-interval '40 days' where id=$1",[evidenceId]);
    await as("authenticated", A, "select public.submit_bhandara($1,1)", [id]);
    await expect(as("authenticated", A,"select public.moderate_bhandara($1,2,'approved','','')",[id])).rejects.toThrow();
    expect(await as("authenticated", B,"select id from public.submission_evidence where id=$1",[evidenceId])).toEqual([]);
    await expect(as("anon",null,"select * from public.submission_evidence")).rejects.toThrow();
    expect(await staff("select id from public.submission_evidence where id=$1",[evidenceId])).toHaveLength(1);
    const before = await as("service_role",null,"select * from public.claim_evidence_cleanup()");
    expect(before.some((row)=>row.id===evidenceId)).toBe(false);
    await staff("select public.moderate_bhandara($1,2,'approved','','Reviewed current evidence')",[id]);
    const publicRows = await as("anon",null,"select * from public.public_bhandaras where id=$1",[id]);
    expect(publicRows).toHaveLength(1);
    for (const key of ["capture_latitude","capture_longitude","object_path","fingerprint","private_note","contributor_id"]) expect(publicRows[0]).not.toHaveProperty(key);
    const due = await as("service_role",null,"select * from public.claim_evidence_cleanup()");
    expect(due.some((row)=>row.id===evidenceId)).toBe(true);
    const retry = await as("service_role",null,"select * from public.claim_evidence_cleanup()");
    expect(retry.some((row)=>row.id===evidenceId)).toBe(true);
    await as("service_role",null,"select public.finish_evidence_cleanup($1)",[evidenceId]);
    await as("service_role",null,"select public.finish_evidence_cleanup($1)",[evidenceId]);
    expect((await db.query("select state,object_path,capture_latitude,capture_longitude,captured_at,accuracy_meters from public.submission_evidence where id=$1",[evidenceId])).rows[0]).toEqual({state:"deleted",object_path:null,capture_latitude:null,capture_longitude:null,captured_at:null,accuracy_meters:null});
    expect(await as("anon",null,"select id from public.public_bhandaras where id=$1",[id])).toHaveLength(1);
    expect((await db.query<{ public: boolean }>("select public from storage.buckets where id='bhandara-evidence'")).rows[0].public).toBe(false);
  });
  it("allows no capture location and supports corrections then rejection cleanup", async () => {
    const id=await draft(), evidenceId=randomUUID();
    await as("service_role",null,"select public.reserve_evidence($1,$2,$3)",[A,id,evidenceId]);
    await as("service_role",null,"select public.complete_evidence($1,$2,null,'[]'::jsonb)",[evidenceId,"b".repeat(64)]);
    await as("authenticated",A,"select public.submit_bhandara($1,1)",[id]);
    await staff("select public.moderate_bhandara($1,2,'changes_requested','Please clarify the address','')",[id]);
    expect((await as("service_role",null,"select * from public.claim_evidence_cleanup()")).some(row=>row.id===evidenceId)).toBe(false);
    await as("authenticated",A,"select public.submit_bhandara($1,3)",[id]);
    await staff("select public.moderate_bhandara($1,4,'rejected','The event cannot be corroborated','')",[id]);
    await as("service_role",null,"update public.bhandaras set starts_at=now()-interval '2 days',ends_at=now()-interval '1 day' where id=$1",[id]);
    expect((await as("service_role",null,"select * from public.claim_evidence_cleanup()")).some(row=>row.id===evidenceId)).toBe(false);
    await as("service_role",null,"update public.moderation_actions set created_at=now()-interval '8 days' where bhandara_id=$1 and decision='rejected'",[id]);
    await as("service_role",null,"update public.bhandaras set updated_at=now() where id=$1",[id]);
    expect((await as("service_role",null,"select * from public.claim_evidence_cleanup()")).some(row=>row.id===evidenceId)).toBe(true);
    expect(await as("anon",null,"select id from public.public_bhandaras where id=$1",[id])).toEqual([]);
  });
});
