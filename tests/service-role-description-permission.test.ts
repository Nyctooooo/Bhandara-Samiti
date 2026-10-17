import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

let db: PGlite;
const migration = readFileSync("supabase/migrations/20261017162636_grant_service_role_public_listing_description.sql", "utf8");
async function asRole(role: "anon" | "authenticated" | "service_role", sql: string) {
  await db.exec(`begin; set local role ${role}`);
  try { return (await db.query(sql)).rows; }
  finally { await db.exec("rollback"); }
}
const snapshotSQL = `select
  (select jsonb_agg(b order by id) from public.bhandaras b) as listings,
  (select jsonb_agg(i order by id) from public.bhandara_images i) as images,
  (select jsonb_object_agg(c.relname,pg_get_viewdef(c.oid,true)||c.relacl::text)
    from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='v') as views,
  (select jsonb_object_agg(c.relname,c.relrowsecurity) from pg_class c
    join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r') as rls,
  (select jsonb_agg(p order by policyname) from pg_policies p where schemaname='public') as policies,
  (select jsonb_object_agg(p.proname,pg_get_functiondef(p.oid)) from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace where n.nspname='private') as function_definitions,
  (select proacl::text from pg_proc where oid='private.unrelated_helper(text)'::regprocedure) as unrelated_acl,
  (select nspacl::text from pg_namespace where nspname='private') as schema_acl`;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema private;
    grant usage on schema private to service_role;
    create table public.bhandaras(id integer primary key,description text,status text,latitude float8,longitude float8);
    create table public.bhandara_images(id integer primary key,bhandara_id integer,alt text);
    insert into public.bhandaras values(1,'Public description','approved',28.6,77.2),(2,'Private draft','draft',28.7,77.1);
    insert into public.bhandara_images values(1,1,'Public image'),(2,2,'Private image');
    alter table public.bhandaras enable row level security;
    alter table public.bhandara_images enable row level security;
    create policy private_base on public.bhandaras for select to authenticated using(false);
    create function private.public_listing_description(raw text) returns text language sql immutable strict set search_path='' as 'select raw';
    create function private.unrelated_helper(raw text) returns text language sql immutable as 'select raw';
    revoke all on function private.public_listing_description(text),private.unrelated_helper(text) from public;
    grant execute on function private.public_listing_description(text) to anon,authenticated;
    create view public.public_bhandaras with(security_barrier=true) as
      select id,private.public_listing_description(description) as description,
        null::float8 as latitude,null::float8 as longitude from public.bhandaras where status='approved';
    create view public.public_images with(security_barrier=true) as
      select i.id,i.alt from public.bhandara_images i join public.bhandaras b on b.id=i.bhandara_id where b.status='approved';
    grant select on public.public_bhandaras,public.public_images to anon,authenticated,service_role;
  `);
});
afterAll(async () => { await db?.close(); });

it("fixes the service-role function/view failure without granting public writes or changing other objects", async () => {
  const before = (await db.query(snapshotSQL)).rows;
  await expect(asRole("service_role", "select private.public_listing_description('Public description')")).rejects.toMatchObject({ code: "42501" });
  await expect(asRole("service_role", "select description from public.public_bhandaras")).rejects.toMatchObject({ code: "42501" });
  await db.exec(migration);
  expect(await asRole("service_role", "select private.public_listing_description('Public description') as description"))
    .toEqual([{ description: "Public description" }]);
  for (const role of ["anon", "authenticated", "service_role"] as const) {
    expect(await asRole(role, "select * from public.public_bhandaras")).toEqual([
      { id: 1, description: "Public description", latitude: null, longitude: null },
    ]);
    expect(await asRole(role, "select alt from public.public_images")).toEqual([{ alt: "Public image" }]);
  }
  const writes = await db.query<{ allowed: boolean }>(`select has_table_privilege(r.role_name,c.oid,p.privilege) as allowed
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    cross join unnest(array['anon','authenticated']) as r(role_name)
    cross join unnest(array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) as p(privilege)
    where n.nspname='public' and c.relname in ('public_bhandaras','public_images')`);
  expect(writes.rows).toHaveLength(28);
  expect(writes.rows.every((row) => row.allowed === false)).toBe(true);
  expect((await db.query(snapshotSQL)).rows).toEqual(before);
  expect((await db.query("select has_function_privilege('service_role','private.unrelated_helper(text)','EXECUTE') as allowed")).rows)
    .toEqual([{ allowed: false }]);
});
