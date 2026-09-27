import { describe, expect, it } from "vitest";
import { saveTarget, saved, type DraftSaveSession } from "../src/lib/listing-save";

describe("new listing idempotency", () => {
  it("uses one UUID across initial retries and switches to versioned updates", () => {
    const session: DraftSaveSession = {};
    const first = saveTarget(session);
    expect(first).toHaveProperty("request_id");
    expect((first as { request_id: string }).request_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(saveTarget(session)).toEqual(first);
    const id = crypto.randomUUID();
    saved(session, id);
    expect(saveTarget(session)).toEqual({ id, version: 1 });
    saved(session, id);
    expect(saveTarget(session)).toEqual({ id, version: 2 });
  });
  it("keeps existing-listing edits on their id and expected version", () => {
    const session: DraftSaveSession = {};
    const existing = { id: crypto.randomUUID(), version: 7 };
    expect(saveTarget(session, existing)).toEqual(existing);
    expect(session.requestId).toBeUndefined();
  });
});
