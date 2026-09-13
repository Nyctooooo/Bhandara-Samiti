import pg from "pg";
import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
try {
  process.loadEnvFile(".env.local");
} catch {}
if (!process.env.DATABASE_URL)
  throw new Error("Set DATABASE_URL in the ignored .env.local file first.");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(
    "select pg_advisory_lock(hashtext('bhandara-migrations'))",
  );
  await client.query("create schema if not exists private");
  await client.query(
    "create table if not exists private.schema_migrations(name text primary key,checksum text not null,applied_at timestamptz default now())",
  );
  const files = (await readdir("supabase/migrations"))
    .filter((n) => n.endsWith(".sql"))
    .sort();
  for (const name of files) {
    const sql = await readFile(`supabase/migrations/${name}`, "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const prior = await client.query(
      "select checksum from private.schema_migrations where name=$1",
      [name],
    );
    if (prior.rows.length) {
      if (prior.rows[0].checksum !== checksum)
        throw new Error(
          `Applied migration changed: ${name}. Restore it and add a new migration.`,
        );
      continue;
    }
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query(
        "insert into private.schema_migrations(name,checksum) values($1,$2)",
        [name, checksum],
      );
      await client.query("commit");
      console.log(`Applied ${name}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
} catch (error) {
  console.error(
    "Migration failed:",
    error instanceof Error ? error.message : "unknown error",
  );
  process.exitCode = 1;
} finally {
  await client.end();
}
