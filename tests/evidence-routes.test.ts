import { afterEach, beforeEach, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ identity: vi.fn(), rate: vi.fn(), rpc: vi.fn(), storage: vi.fn(), download: vi.fn(), remove: vi.fn(), row: vi.fn() }));
vi.mock("../src/lib/server/supabase", () => ({ identity: m.identity, serviceClient: () => ({ rpc: m.rpc, storage: { from: m.storage } }) }));
vi.mock("../src/lib/server/security", async () => ({ ...await vi.importActual<typeof import("../src/lib/server/security")>("../src/lib/server/security"), rateLimit: m.rate }));
import { GET } from "../src/app/api/evidence/[id]/route";
import { POST } from "../src/app/api/jobs/evidence/route";
const id = "11111111-1111-4111-8111-111111111111";
const who = (access: Record<string, unknown>) => ({ user: { id }, access, db: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: m.row }) }) }) } });
beforeEach(() => {
  vi.resetAllMocks();
  m.rate.mockResolvedValue(undefined);
  m.storage.mockReturnValue({ download: m.download, remove: m.remove });
  m.row.mockResolvedValue({ data: { state: "available", object_path: "private.webp" } });
  m.download.mockResolvedValue({ data: new Blob(["fixture"], { type: "image/webp" }) });
});
afterEach(() => vi.unstubAllEnvs());
it("denies anonymous, contributors and incomplete staff sessions before storage", async () => {
  for (const identity of [null, who({ contributor: true }), who({ moderator: true, adminPassword: false, sessionActive: true }), who({ moderator: true, adminPassword: true, sessionActive: false })]) {
    m.identity.mockResolvedValue(identity);
    expect((await GET(new Request("https://local.test/api/evidence/" + id), { params: Promise.resolve({ id }) })).status).toBe(404);
  }
  expect(m.row).not.toHaveBeenCalled();
  expect(m.storage).not.toHaveBeenCalled();
});
it.each(["owner", "moderator"])("allows %s only after session authorization and the RLS row check", async (role) => {
  m.identity.mockResolvedValue(who({ role, moderator: true, adminPassword: true, sessionActive: true }));
  const response = await GET(new Request("https://local.test/api/evidence/" + id), { params: Promise.resolve({ id }) });
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(m.storage).toHaveBeenCalledWith("bhandara-evidence");
  m.storage.mockClear(); m.row.mockResolvedValue({ data: { state: "deleted", object_path: null } });
  expect((await GET(new Request("https://local.test/api/evidence/" + id), { params: Promise.resolve({ id }) })).status).toBe(404);
  expect(m.storage).not.toHaveBeenCalled();
});
it("authenticates cleanup and never finishes a failed storage deletion", async () => {
  vi.stubEnv("CRON_SECRET", "local-test-secret");
  const request = (token: string) => new Request("https://local.test/api/jobs/evidence", { method: "POST", headers: { authorization: `Bearer ${token}` } });
  expect((await POST(request("wrong"))).status).toBe(401);
  expect(m.rpc).not.toHaveBeenCalled();
  m.rpc.mockImplementation(async (name: string) => name === "claim_evidence_cleanup" ? { data: [{ id, object_path: "private.webp" }] } : { error: null });
  m.remove.mockResolvedValue({ error: { message: "storage failure" } });
  expect((await POST(request("local-test-secret"))).status).toBe(503);
  expect(m.rpc).not.toHaveBeenCalledWith("finish_evidence_cleanup", expect.anything());
  m.remove.mockResolvedValue({ error: null });
  expect((await POST(request("local-test-secret"))).status).toBe(200);
  expect(m.rpc).toHaveBeenCalledWith("finish_evidence_cleanup", { evidence_id: id });
});
