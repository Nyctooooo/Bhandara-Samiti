// Read-only operator check. Never prints credentials, hashes, tokens or metadata.
import pg from "pg";
try { process.loadEnvFile(".env.local"); } catch {}
console.log(JSON.stringify({
  savedAdminEmail: process.env.ADMIN_EMAIL || null,
  savedAdminId: process.env.ADMIN_USER_ID || null,
  savedAdminPasswordPresent: Boolean(process.env.ADMIN_PASSWORD),
}));
if (!process.env.DATABASE_URL) {
  console.log("Database connection is not configured.");
  process.exit(1);
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
try {
  await client.connect();
  await client.query("BEGIN READ ONLY");
  await client.query("SET LOCAL statement_timeout = '5s'");
  const result = await client.query("SELECT u.id, u.email, a.active FROM private.admins a JOIN auth.users u ON u.id = a.user_id ORDER BY a.active DESC, u.created_at LIMIT 20");
  console.log(JSON.stringify({ adminAccounts: result.rows }));
  await client.query("ROLLBACK");
} catch (error) {
  console.log(JSON.stringify({ databaseCheckFailed: true, code: error.code || "CONNECTION_FAILED" }));
  process.exitCode = 1;
} finally {
  await client.end();
}
