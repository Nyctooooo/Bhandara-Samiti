import pg from "pg";
try {
  process.loadEnvFile(".env.local");
} catch {}
const id = process.argv[2];
if (
  !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id || "",
  )
)
  throw new Error(
    "Usage: npm run db:bootstrap-admin -- <existing-auth-user-uuid>",
  );
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL locally.");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("begin");
  const user = await client.query("select id from auth.users where id=$1", [
    id,
  ]);
  if (!user.rows.length)
    throw new Error("Create the Auth user in Supabase first; that user does not exist.");
  await client.query(
    "insert into private.admins(user_id) values($1) on conflict(user_id) do update set active=true",
    [id],
  );
  await client.query(
    "insert into public.audit_logs(actor_role,action,resource_type,resource_id) values('operator','ADMIN_PROVISIONED','auth',$1)",
    [id],
  );
  await client.query("commit");
  console.log("Admin role provisioned. Set a strong password through Supabase Auth, then use /admin/login. TOTP MFA remains mandatory.");
} catch (e) {
  await client.query("rollback");
  console.error(
    "Admin provisioning failed:",
    e instanceof Error ? e.message : "unknown error",
  );
  process.exitCode = 1;
} finally {
  await client.end();
}
