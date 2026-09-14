import pg from "pg";
import { createHash } from "node:crypto";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
process.loadEnvFile(".env.local");
const report = { time: new Date().toISOString(), scope: "Read-only hosted catalog and anonymous HTTP probes; no account or data mutation", environment: {}, catalog: {}, publicProbes: [] };
for (const key of ["SUPABASE_SERVICE_ROLE_KEY", "DATABASE_URL", "TURNSTILE_SECRET_KEY", "NEXT_PUBLIC_TURNSTILE_SITE_KEY", "RATE_LIMIT_SALT", "TRUSTED_PROXY", "VAPID_PRIVATE_KEY", "NEXT_PUBLIC_VAPID_PUBLIC_KEY", "CRON_SECRET", "VAPID_SUBJECT", "BUY_ME_A_COFFEE_URL"])
  report.environment[key] = Boolean(process.env[key]);
report.environment.originIsHttps = process.env.APP_ORIGIN?.startsWith("https://") || false;
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
try {
  await client.connect();
  await client.query("BEGIN READ ONLY");
  await client.query("SET LOCAL statement_timeout = '8s'");
  const queries = {
    tables: "select n.nspname as schema,c.relname as table,c.relrowsecurity as rls,c.relforcerowsecurity as force_rls from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind='r' order by 1,2",
    policies: "select schemaname,tablename,policyname,roles,cmd,qual,with_check from pg_policies where schemaname in ('public','private','storage') order by 1,2,3",
    tableGrants: "select table_schema,table_name,grantee,privilege_type from information_schema.role_table_grants where table_schema in ('public','private') and grantee in ('anon','authenticated','PUBLIC') order by 1,2,3,4",
    functions: "select n.nspname as schema,p.proname,p.prosecdef as security_definer,p.proconfig,p.proacl::text as acl from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') order by 1,2",
    bucket: "select id,public,file_size_limit,allowed_mime_types from storage.buckets where id='bhandara-media'",
    migrations: "select name,checksum from private.schema_migrations order by name",
    counts: "select (select count(*) from public.public_bhandaras) as public_listings,(select count(*) from private.admins where active) as active_admins,(select count(*) from public.contributors where status='verified') as verified_contributors",
    indexes: "select schemaname,tablename,indexname,indexdef from pg_indexes where schemaname in ('public','private') order by 1,2,3",
    functionBodies: "select n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')' as signature,p.prosrc from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private')",
  };
  for (const [name, sql] of Object.entries(queries)) {
    await client.query("SAVEPOINT audit_probe");
    try { report.catalog[name] = (await client.query(sql)).rows; }
    catch (error) { report.catalog[name] = { errorCode: error.code || "UNKNOWN" }; await client.query("ROLLBACK TO SAVEPOINT audit_probe"); }
    await client.query("RELEASE SAVEPOINT audit_probe");
  }
  report.localMigrationMatch = [];
  for (const name of (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort()) {
    const checksum = createHash("sha256").update(await readFile(`supabase/migrations/${name}`)).digest("hex");
    const remote = Array.isArray(report.catalog.migrations) && report.catalog.migrations.find(row => row.name === name);
    report.localMigrationMatch.push({ name, applied: Array.isArray(report.catalog.migrations) ? Boolean(remote) : null, matches: remote ? remote.checksum === checksum : null });
  }
  await client.query("ROLLBACK");
} catch (error) { report.databaseError = error.code || "CONNECTION_FAILED"; }
finally { await client.end(); }
// Compare live function bodies with the complete local migration sequence.
const local = new PGlite();
await local.exec("create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz,not_after timestamptz);create function auth.uid() returns uuid language sql as $$select null::uuid$$;create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);");
for (const name of (await readdir("supabase/migrations")).filter(n=>n.endsWith(".sql")).sort()) await local.exec(await readFile(`supabase/migrations/${name}`,"utf8"));
const localBodies = (await local.query("select n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')' as signature,p.prosrc from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private')")).rows;
const digest = body => createHash("sha256").update(body.trim().replace(/\s+/g," ")).digest("hex");
report.functionComparison = localBodies.map(fn => {
  const live = Array.isArray(report.catalog.functionBodies) && report.catalog.functionBodies.find(r=>r.signature===fn.signature);
  return { signature: fn.signature, present: Boolean(live), bodyMatchesLocal: live ? digest(live.prosrc)===digest(fn.prosrc) : null };
});
delete report.catalog.functionBodies;
await local.close();
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
for (const path of ["/auth/v1/settings", "/rest/v1/public_bhandaras?select=id&limit=0", "/rest/v1/bhandaras?select=id&limit=0", "/rest/v1/contributors?select=id&limit=0", "/rest/v1/audit_logs?select=id&limit=0", "/storage/v1/object/public/bhandara-media/audit-nonexistent.webp"]) {
  try {
    const res = await fetch(base + path, { headers: { apikey: key }, signal: AbortSignal.timeout(10000) });
    const body = await res.json().catch(() => ({}));
    report.publicProbes.push({ path, status: res.status, code: body.code || body.error || null, ...(path === "/auth/v1/settings" ? { emailEnabled: body.external?.email, disableSignup: body.disable_signup } : {}) });
  } catch { report.publicProbes.push({ path, error: "NETWORK_UNAVAILABLE" }); }
}
await mkdir("docs/final-audit-evidence", { recursive: true });
await writeFile("docs/final-audit-evidence/live-readonly.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ databaseError: report.databaseError || null, migrationLedger: report.catalog.migrations, functionComparison: report.functionComparison, bucket: report.catalog.bucket, counts: report.catalog.counts, environment: report.environment, publicProbes: report.publicProbes }, null, 2));
