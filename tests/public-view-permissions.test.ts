import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

let db: PGlite;
let originalState: unknown;
const migration = readFileSync("supabase/migrations/20261017035356_restrict_public_view_writes.sql", "utf8");
const stateSQL = `select
  (select jsonb_agg(b order by id) from public.bhandaras b) as listings,
  (select jsonb_agg(i order by id) from public.bhandara_images i) as images,
  (select jsonb_object_agg(relname,pg_get_viewdef(c.oid,true)) from pg_class c
    join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='v') as views,
  (select jsonb_agg(p order by policyname) from pg_policies p where schemaname='public') as policies,
  (select jsonb_object_agg(relname,relrowsecurity) from pg_class c
    join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r') as rls,
  (select prosrc||coalesce(proacl::text,'') from pg_proc where proname='trusted_title') as trusted_function,
  (select jsonb_agg(has_table_privilege('service_role',c.oid,p.privilege) order by c.relname,p.privilege)
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) as p(privilege)
    where n.nspname='public' and c.relname in ('public_bhandaras','public_images')) as service_privileges`;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create table public.bhandaras(id integer primary key,title text,status text,latitude float8,longitude float8);
    create table public.bhandara_images(id integer primary key,bhandara_id integer,alt text);
    insert into public.bhandaras values(1,'Approved meal','approved',28.6,77.2),(2,'Private draft','draft',28.7,77.1);
    insert into public.bhandara_images values(1,1,'Public meal'),(2,2,'Private meal');
    alter table public.bhandaras enable row level security;
    alter table public.bhandara_images enable row level security;
    create policy private_base on public.bhandaras for select to authenticated using(false);
    create view public.public_bhandaras with(security_barrier=true) as
      select id,title,null::float8 as latitude,null::float8 as longitude from public.bhandaras where status='approved';
    create view public.public_images with(security_barrier=true) as
      select i.id,i.bhandara_id,i.alt from public.bhandara_images i join public.bhandaras b on b.id=i.bhandara_id where b.status='approved';
    grant all on public.public_bhandaras,public.public_images to public,anon,authenticated,service_role;
    grant all on public.bhandaras,public.bhandara_images to service_role;
    create function public.trusted_title(integer) returns text language sql stable security definer set search_path='' as
      'select title from public.bhandaras where id=$1';
    revoke all on function public.trusted_title(integer) from public;
    grant execute on function public.trusted_title(integer) to service_role;
  `);
  originalState = (await db.query(stateSQL)).rows;
  await db.exec(migration);
});
afterAll(async () => { await db?.close(); });

it("keeps public reads approved-only and coordinate-free for both roles", async () => {
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`begin; set local role ${role}`);
    try {
      expect((await db.query("select * from public.public_bhandaras")).rows).toEqual([
        { id: 1, title: "Approved meal", latitude: null, longitude: null },
      ]);
      expect((await db.query("select alt from public.public_images")).rows).toEqual([{ alt: "Public meal" }]);
    } finally { await db.exec("rollback"); }
  }
});

it("removes every effective write privilege and the PUBLIC grant on both views", async () => {
  const result = await db.query<{ allowed: boolean }>(`select has_table_privilege(r.role_name,c.oid,p.privilege) as allowed
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    cross join unnest(array['anon','authenticated']) as r(role_name)
    cross join unnest(array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) as p(privilege)
    where n.nspname='public' and c.relname in ('public_bhandaras','public_images')`);
  expect(result.rows).toHaveLength(28);
  expect(result.rows.every((row) => row.allowed === false)).toBe(true);
  const publicGrants = await db.query(`select a.privilege_type from pg_class c
    join pg_namespace n on n.oid=c.relnamespace cross join lateral aclexplode(c.relacl) a
    where n.nspname='public' and c.relname in ('public_bhandaras','public_images') and a.grantee=0`);
  expect(publicGrants.rows).toEqual([]);
});

it.each(["anon", "authenticated"])("rejects direct listing INSERT, UPDATE and DELETE as %s", async (role) => {
  for (const statement of [
    "insert into public.public_bhandaras(id,title) values(3,'Unreviewed meal')",
    "update public.public_bhandaras set title='Changed' where id=1",
    "delete from public.public_bhandaras where id=1",
  ]) {
    await db.exec(`begin; set local role ${role}`);
    try { await expect(db.exec(statement)).rejects.toMatchObject({ code: "42501" }); }
    finally { await db.exec("rollback"); }
  }
});

it("preserves stored records, view definitions, RLS, trusted functions and service-role access", async () => {
  expect((await db.query(stateSQL)).rows).toEqual(originalState);
  await db.exec("begin; set local role service_role");
  try {
    expect((await db.query("select public.trusted_title(2) as title")).rows).toEqual([{ title: "Private draft" }]);
    await db.exec("explain update public.public_bhandaras set title=title where id=1");
  } finally { await db.exec("rollback"); }
});
