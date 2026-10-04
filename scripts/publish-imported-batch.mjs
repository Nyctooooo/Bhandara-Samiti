#!/usr/bin/env node
// One-time, report-scoped maintenance. Dry-run is the default; never call --apply during preparation.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const REPORT = "import-report-applied.json";
const CONTRIBUTOR_CODE = "BHS-0C0FB7DE445B";
const NOTE = "One-time imported-batch publication (report-scoped maintenance)";
const PREAPPROVED_IDS = new Set([
  "03489cd4-a95a-41c5-967e-50371d9b3a1b",
  "04f2d03e-585a-42e3-af5d-162e7b0c8b8b",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function importedIds(report) {
  if (report?.dry_run !== false || report?.actual_imported !== 59 ||
      !report.imported_ids || Array.isArray(report.imported_ids) || typeof report.imported_ids !== "object") {
    throw new Error("Applied report must contain exactly 59 imported IDs.");
  }
  const ids = Object.values(report.imported_ids);
  if (ids.length !== 59 || ids.some((id) => typeof id !== "string" || !UUID.test(id)) ||
      new Set(ids.map((id) => id.toLowerCase())).size !== 59) {
    throw new Error("Applied report must contain exactly 59 unique UUID values.");
  }
  return ids.map((id) => id.toLowerCase()).sort();
}

export function inspectBatch(ids, rows, contributor, history, priorActions, actor) {
  const issues = [];
  const idSet = new Set(ids);
  if (ids.length !== 59 || idSet.size !== 59) issues.push("Report ID count is not 59 unique UUIDs.");
  if (!contributor || contributor.code !== CONTRIBUTOR_CODE || contributor.status !== "verified") {
    issues.push("The specified contributor is not currently verified.");
  }
  if (rows.length !== 59 || new Set(rows.map((row) => row.id)).size !== 59) {
    issues.push("The database did not return exactly 59 distinct listings.");
  }
  for (const row of rows) {
    if (!idSet.has(row.id)) issues.push(`Unexpected database listing ID: ${row.id}`);
    if (row.contributor_id !== contributor?.id) issues.push(`Contributor mismatch: ${row.id}`);
    if (row.replaces_id) issues.push(`Replacement listing could affect another row: ${row.id}`);
    if (!["pending", "archived", "approved"].includes(row.status)) issues.push(`Unexpected status ${row.status}: ${row.id}`);
    if (!row.recurring && row.ends_at && new Date(row.ends_at).getTime() < Date.now()) {
      issues.push(`One-time event has ended: ${row.id}`);
    }
  }
  const pending = rows.filter((row) => row.status === "pending");
  const archived = rows.filter((row) => row.status === "archived");
  const approved = rows.filter((row) => row.status === "approved");
  for (const id of PREAPPROVED_IDS) {
    if (!idSet.has(id)) issues.push(`Expected already-approved listing is outside the report: ${id}`);
  }
  if (archived.length === 2) {
    for (const row of archived) {
      const actions = history.filter((action) => action.bhandara_id === row.id);
      const previous = actions.at(-2), latest = actions.at(-1);
      const seconds = previous && latest ? (new Date(latest.created_at) - new Date(previous.created_at)) / 1000 : NaN;
      if (previous?.decision !== "approved" || latest?.decision !== "archived" ||
          previous.actor_id !== latest.actor_id || !Number.isFinite(seconds) || seconds <= 0 || seconds > 30) {
        issues.push(`Archived listing lacks the confirmed approval-to-archive sequence: ${row.id}`);
      }
    }
  }
  const approvedIds = new Set(approved.map((row) => row.id));
  const expectedApproved = approved.length === PREAPPROVED_IDS.size &&
    [...PREAPPROVED_IDS].every((id) => approvedIds.has(id));
  const changedIds = new Set(ids.filter((id) => !PREAPPROVED_IDS.has(id)));
  const completedActions = priorActions.filter((action) =>
    action.decision === "approved" && action.private_note === NOTE && changedIds.has(action.bhandara_id));
  const initial = pending.length === 55 && archived.length === 2 && expectedApproved && priorActions.length === 0;
  const completed = pending.length === 0 && archived.length === 0 && approved.length === 59 &&
    priorActions.length === 57 && completedActions.length === 57 &&
    new Set(completedActions.map((action) => action.bhandara_id)).size === 57;
  if (!initial && !completed) issues.push("Batch is neither the expected 55 pending / 2 archived / 2 specified approved state nor a verified completed rerun.");
  if (!actor || actor.active !== true || actor.role !== "owner") {
    issues.push("An active owner actor is required.");
  }
  const ready = issues.length === 0 && initial;
  const done = issues.length === 0 && completed;
  return {
    report_ids_count: ids.length,
    matched_db_rows: rows.length,
    contributor: { code: CONTRIBUTOR_CODE, status: contributor?.status ?? "missing", verified: contributor?.status === "verified" },
    actor: actor ? { id: actor.user_id, role: actor.role, active: actor.active } : null,
    pending_count: pending.length,
    accidental_archived_count: archived.length,
    already_approved_count: approved.length,
    already_approved: approved.length,
    already_approved_rows: approved.map((row) => ({ id: row.id, title: row.title })),
    would_approve_pending: ready ? pending.length : 0,
    would_restore_and_approve: ready ? archived.length : 0,
    would_change: ready ? pending.length + archived.length : 0,
    expected_final_approved: ready || done ? 59 : 0,
    changes: ready ? rows.filter((row) => row.status === "pending" || row.status === "archived")
      .map((row) => ({ id: row.id, title: row.title, from: row.status, to: "approved" })) : [],
    moderation_action: ready ? `approved, actor ${actor?.user_id ?? "unavailable"}, one action per changed listing` : "none (preflight refused or batch complete)",
    audit_action: ready ? "Bhandara UPDATE trigger plus one maintenance audit entry per changed listing" : "none (preflight refused or batch complete)",
    unexpected_states: issues,
    would_publish: ready ? 57 : 0,
    already_completed: done,
  };
}

export async function publishImportedBatch(client, ids, { apply = false, actorId } = {}) {
  await client.query(apply ? "BEGIN ISOLATION LEVEL SERIALIZABLE" : "BEGIN READ ONLY");
  try {
    const contributors = await client.query(
      "select id,code,status from public.contributors where code=$1", [CONTRIBUTOR_CODE]);
    const listings = await client.query(
      `select id,contributor_id,title,status,version,recurring,ends_at,replaces_id
       from public.bhandaras where id = any($1::uuid[]) order by id ${apply ? "for update" : ""}`, [ids]);
    const archivedIds = listings.rows.filter((row) => row.status === "archived").map((row) => row.id);
    const history = archivedIds.length ? await client.query(
      "select bhandara_id,actor_id,decision,created_at from public.moderation_actions where bhandara_id = any($1::uuid[]) order by bhandara_id,created_at,id", [archivedIds]) : { rows: [] };
    const prior = await client.query(
      "select bhandara_id,decision,private_note from public.moderation_actions where bhandara_id = any($1::uuid[]) and private_note=$2", [ids, NOTE]);
    const actors = await client.query(actorId
      ? "select user_id,active,role from private.admins where user_id=$1"
      : "select user_id,active,role from private.admins where active and role='owner'",
      actorId ? [actorId] : []);
    const report = inspectBatch(ids, listings.rows, contributors.rows.length === 1 ? contributors.rows[0] : null,
      history.rows, prior.rows, actors.rows.length === 1 ? actors.rows[0] : null);
    if (!apply) {
      await client.query("ROLLBACK");
      return { ...report, execution: "DRY RUN / APPLY NOT EXECUTED" };
    }
    if (report.unexpected_states.length) throw new Error(`Publication refused: ${report.unexpected_states.join(" ")}`);
    if (report.already_completed) {
      await client.query("COMMIT");
      return { ...report, execution: "ALREADY COMPLETE; NO WRITES" };
    }
    for (const row of listings.rows.filter((listing) => listing.status === "pending" || listing.status === "archived")) {
      const changed = await client.query(
        `update public.bhandaras set status='approved',version=version+1,updated_at=now(),
           approved_by=case when status='pending' then $4::uuid else approved_by end,
           approved_at=case when status='pending' then now() else approved_at end
         where id=$1 and status=$2 and version=$3 returning id`,
        [row.id, row.status, row.version, actorId]);
      if (changed.rows.length !== 1 || changed.rows[0].id !== row.id) throw new Error(`Listing changed during publication: ${row.id}`);
      await client.query(
        "insert into public.moderation_actions(bhandara_id,actor_id,decision,feedback,private_note) values($1,$2,'approved','',$3)",
        [row.id, actorId, NOTE]);
      await client.query(
        "insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id,metadata) values($1,$2,'IMPORTED_BATCH_APPROVED','bhandaras',$3,$4::jsonb)",
        [actorId, actors.rows[0].role, row.id, JSON.stringify({ prior_status: row.status, report: REPORT })]);
    }
    await client.query("COMMIT");
    return { ...report, execution: "APPLIED" };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== "--apply" && !arg.startsWith("--actor-id=")) ||
      args.filter((arg) => arg === "--apply").length > 1 || args.filter((arg) => arg.startsWith("--actor-id=")).length > 1) {
    throw new Error("Usage: node scripts/publish-imported-batch.mjs [--actor-id=UUID] [--apply]");
  }
  const apply = args.includes("--apply");
  const actorId = args.find((arg) => arg.startsWith("--actor-id="))?.slice("--actor-id=".length);
  if (actorId && !UUID.test(actorId)) throw new Error("--actor-id must be a UUID.");
  if (apply && !actorId) throw new Error("--apply requires an explicit active owner --actor-id.");
  const cwd = process.cwd();
  const report = JSON.parse(fs.readFileSync(path.join(cwd, REPORT), "utf8"));
  const ids = importedIds(report);
  const envPath = path.join(cwd, ".env.local");
  if (fs.existsSync(envPath)) process.loadEnvFile(envPath);
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required in the local environment.");
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const result = await publishImportedBatch(client, ids, { apply, actorId: actorId?.toLowerCase() });
    console.log(JSON.stringify(result, null, 2));
    if (result.unexpected_states.length) process.exitCode = 2;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    // Connection errors can include credentials; never echo raw database exceptions.
    const code = typeof error?.code === "string" && /^[A-Z0-9]{2,12}$/.test(error.code) ? ` (${error.code})` : "";
    console.error(`Publication preflight failed${code}. No database changes were made unless --apply completed successfully.`);
    process.exitCode = 1;
  });
}
