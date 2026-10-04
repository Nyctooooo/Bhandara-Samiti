import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { importedIds, inspectBatch, publishImportedBatch } from "../scripts/publish-imported-batch.mjs";

const contributor = { id: randomUUID(), code: "BHS-0C0FB7DE445B", status: "verified" };
const actor = { user_id: randomUUID(), active: true, role: "owner" };
const note = "One-time imported-batch publication (report-scoped maintenance)";
const preapprovedIds = [
  "03489cd4-a95a-41c5-967e-50371d9b3a1b",
  "04f2d03e-585a-42e3-af5d-162e7b0c8b8b",
];

function fixture(pending = 55, archived = 2, approved = 2) {
  expect(pending + archived + approved).toBe(59);
  const ids = [...Array.from({ length: 57 }, () => randomUUID()), ...preapprovedIds];
  const rows = ids.map((id, index) => ({
    id, contributor_id: contributor.id, title: `Meal ${index}`, version: 1,
    status: index < pending ? "pending" : index < pending + archived ? "archived" : "approved",
    recurring: true, ends_at: null, replaces_id: null,
  }));
  const history = rows.filter((row) => row.status === "archived").flatMap((row) => [
    { bhandara_id: row.id, actor_id: actor.user_id, decision: "approved", created_at: "2026-10-04T00:00:00Z" },
    { bhandara_id: row.id, actor_id: actor.user_id, decision: "archived", created_at: "2026-10-04T00:00:10Z" },
  ]);
  return { ids, rows, history };
}

function database(data: ReturnType<typeof fixture>, prior: object[] = [], failUpdate = false) {
  const calls: string[] = [];
  const writes: Array<{ sql: string; params: unknown[] }> = [];
  const client = {
    calls,
    writes,
    async query(sql: string, params: unknown[] = []) {
      calls.push(sql);
      if (sql.includes("from public.contributors")) return { rows: [contributor] };
      if (sql.includes("from public.bhandaras")) return { rows: data.rows };
      if (sql.includes("from public.moderation_actions") && sql.includes("created_at")) return { rows: data.history };
      if (sql.includes("from public.moderation_actions")) return { rows: prior };
      if (sql.includes("from private.admins")) return { rows: [actor] };
      if (sql.startsWith("update public.bhandaras")) {
        writes.push({ sql, params });
        if (failUpdate) throw new Error("Simulated update failure");
        return { rows: [{ id: params[0] }] };
      }
      if (sql.startsWith("insert into ")) writes.push({ sql, params });
      return { rows: [] };
    },
  };
  return client;
}

describe("one-time imported batch publication", () => {
  it("refuses a non-59 or duplicate report batch", () => {
    expect(() => importedIds({ dry_run: false, actual_imported: 1, imported_ids: { a: randomUUID() } })).toThrow(/59/);
    const id = randomUUID();
    const duplicated = Object.fromEntries(Array.from({ length: 59 }, (_, index) => [index, id]));
    expect(() => importedIds({ dry_run: false, actual_imported: 59, imported_ids: duplicated })).toThrow(/59 unique/);
  });

  it("refuses IDs outside the report and unexpected archives", () => {
    const data = fixture();
    const outside = { ...data.rows[0], id: randomUUID() };
    expect(inspectBatch(data.ids, [outside, ...data.rows.slice(1)], contributor, data.history, [], actor)
      .unexpected_states.join(" ")).toContain("Unexpected database listing ID");
    const wrongArchive = fixture(54, 3, 2);
    expect(inspectBatch(wrongArchive.ids, wrongArchive.rows, contributor, wrongArchive.history, [], actor)
      .unexpected_states.join(" ")).toContain("neither the expected");
    const badHistory = data.history.slice(2);
    expect(inspectBatch(data.ids, data.rows, contributor, badHistory, [], actor)
      .unexpected_states.join(" ")).toContain("lacks the confirmed approval-to-archive sequence");
  });

  it("refuses a different approved pair, owner or contributor mismatch, and unproven archives", () => {
    const data = fixture();
    const wrongApproved = data.rows.map((row, index) => ({
      ...row, status: index === 0 ? "approved" : index === 57 ? "pending" : row.status,
    }));
    expect(inspectBatch(data.ids, wrongApproved, contributor, data.history, [], actor)
      .unexpected_states.join(" ")).toContain("neither the expected");
    expect(inspectBatch(data.ids, data.rows, { ...contributor, id: randomUUID() }, data.history, [], actor)
      .unexpected_states.join(" ")).toContain("Contributor mismatch");
    expect(inspectBatch(data.ids, data.rows, contributor, data.history, [], { ...actor, role: "moderator" })
      .unexpected_states.join(" ")).toContain("active owner");
    expect(inspectBatch(data.ids, data.rows, contributor, data.history.slice(2), [], actor)
      .unexpected_states.join(" ")).toContain("lacks the confirmed approval-to-archive sequence");
  });

  it("runs a real preflight in a read-only transaction with zero writes", async () => {
    const data = fixture();
    const client = database(data);
    const result = await publishImportedBatch(client, data.ids, { actorId: actor.user_id });
    expect(result).toMatchObject({
      report_ids_count: 59, matched_db_rows: 59, pending_count: 55, accidental_archived_count: 2,
      already_approved_count: 2, already_approved: 2, would_approve_pending: 55,
      would_restore_and_approve: 2, would_change: 57, expected_final_approved: 59,
      would_publish: 57, unexpected_states: [], execution: "DRY RUN / APPLY NOT EXECUTED",
    });
    expect(result.changes).toHaveLength(57);
    expect(result.changes.some((change) => preapprovedIds.includes(change.id))).toBe(false);
    expect(client.calls[0]).toBe("BEGIN READ ONLY");
    expect(client.calls.at(-1)).toBe("ROLLBACK");
    expect(client.calls.some((sql) => /^(update|insert|delete)/i.test(sql))).toBe(false);
  });

  it("rolls back an apply transaction on a failed invariant and never writes", async () => {
    const data = fixture(54, 3, 2);
    const client = database(data);
    await expect(publishImportedBatch(client, data.ids, { apply: true, actorId: actor.user_id }))
      .rejects.toThrow(/Publication refused/);
    expect(client.calls[0]).toBe("BEGIN ISOLATION LEVEL SERIALIZABLE");
    expect(client.calls.at(-1)).toBe("ROLLBACK");
    expect(client.calls.some((sql) => /^(update|insert|delete)/i.test(sql))).toBe(false);
  });

  it("writes only the 57 pending and proven archived rows inside one transaction", async () => {
    const data = fixture();
    const client = database(data);
    const result = await publishImportedBatch(client, data.ids, { apply: true, actorId: actor.user_id });
    expect(result.execution).toBe("APPLIED");
    expect(client.calls[0]).toBe("BEGIN ISOLATION LEVEL SERIALIZABLE");
    expect(client.calls.at(-1)).toBe("COMMIT");
    expect(client.writes.filter(({ sql }) => sql.startsWith("update public.bhandaras"))).toHaveLength(57);
    expect(client.writes.filter(({ sql }) => sql.startsWith("insert into public.moderation_actions"))).toHaveLength(57);
    expect(client.writes.filter(({ sql }) => sql.startsWith("insert into public.audit_logs"))).toHaveLength(57);
    expect(client.writes.every(({ params }) => !preapprovedIds.includes(String(params[0])) &&
      !preapprovedIds.includes(String(params[2])))).toBe(true);
  });

  it("rolls back if a guarded row update fails", async () => {
    const data = fixture();
    const client = database(data, [], true);
    await expect(publishImportedBatch(client, data.ids, { apply: true, actorId: actor.user_id }))
      .rejects.toThrow(/Simulated update failure/);
    expect(client.calls.at(-1)).toBe("ROLLBACK");
    expect(client.calls.some((sql) => sql.startsWith("insert into public.moderation_actions"))).toBe(false);
  });

  it("recognizes a fully published rerun without extra actions or updates", async () => {
    const initial = fixture();
    const data = { ...initial, rows: initial.rows.map((row) => ({ ...row, status: "approved" })), history: [] };
    const prior = data.ids.filter((id) => !preapprovedIds.includes(id))
      .map((id) => ({ bhandara_id: id, decision: "approved", private_note: note }));
    const client = database(data, prior);
    const result = await publishImportedBatch(client, data.ids, { apply: true, actorId: actor.user_id });
    expect(result.already_completed).toBe(true);
    expect(result.expected_final_approved).toBe(59);
    expect(result.would_change).toBe(0);
    expect(result.execution).toBe("ALREADY COMPLETE; NO WRITES");
    expect(client.calls.at(-1)).toBe("COMMIT");
    expect(client.calls.some((sql) => /^(update|insert|delete)/i.test(sql))).toBe(false);
  });

  it("refuses a completed rerun with a missing or duplicate batch action", () => {
    const initial = fixture();
    const rows = initial.rows.map((row) => ({ ...row, status: "approved" }));
    const prior = initial.ids.filter((id) => !preapprovedIds.includes(id))
      .map((id) => ({ bhandara_id: id, decision: "approved", private_note: note }));
    expect(inspectBatch(initial.ids, rows, contributor, [], prior.slice(1), actor)
      .unexpected_states).not.toHaveLength(0);
    expect(inspectBatch(initial.ids, rows, contributor, [], [...prior.slice(1), prior[1]], actor)
      .unexpected_states).not.toHaveLength(0);
  });
});
