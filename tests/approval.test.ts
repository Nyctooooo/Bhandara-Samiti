import { describe, expect, it, vi, beforeEach } from "vitest";
import { readApprovalTarget } from "../src/lib/approval";
import { POST } from "../src/app/api/approve/route";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("../src/lib/server/supabase", () => ({
  publicClient: () => ({ rpc: mocks.rpc }),
  origin: () => "https://example.test",
}));

const token = "0f8fad5b-d9cb-469f-a165-70867728950e";

function form(fields: Record<string, string>) {
  return new Request("https://example.test/api/approve", {
    method: "POST",
    body: new URLSearchParams(fields),
  });
}

describe("approval target", () => {
  it("reads the open state without exposing applicant details", () => {
    expect(readApprovalTarget({ state: "open", organization: "Seva Samiti", created_at: "2026-11-01" }))
      .toEqual({ state: "open", organization: "Seva Samiti", createdAt: "2026-11-01" });
  });

  it("reports a used link with its decision", () => {
    expect(readApprovalTarget({ state: "used", decision: "verified" })).toEqual({
      state: "used",
      decision: "verified",
    });
    expect(readApprovalTarget({ state: "used", decision: "nonsense" })).toEqual({
      state: "used",
      decision: null,
    });
  });

  it("handles expired, closed and malformed values", () => {
    expect(readApprovalTarget({ state: "expired" })).toEqual({ state: "expired" });
    expect(readApprovalTarget({ state: "closed" })).toEqual({ state: "closed" });
    expect(readApprovalTarget(null)).toEqual({ state: "unknown" });
    expect(readApprovalTarget({ state: "open" })).toEqual({ state: "unknown" });
    expect(readApprovalTarget("open")).toEqual({ state: "unknown" });
  });
});

describe("approval endpoint", () => {
  beforeEach(() => {
    mocks.rpc.mockReset();
    mocks.rpc.mockResolvedValue({ data: "Seva Samiti", error: null });
  });

  it("approves and redirects back to the page", async () => {
    const response = await POST(form({ token }));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      `https://example.test/approve/${token}?done=1`,
    );
    expect(mocks.rpc).toHaveBeenCalledWith("approve_contributor_via_link", {
      link_token: token,
    });
  });

  it("reports a rejected approval without leaking the database error", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "expired" } });
    const response = await POST(form({ token }));
    expect(response.headers.get("location")).toBe(
      `https://example.test/approve/${token}?error=1`,
    );
  });

  it("rejects a missing or malformed token before touching the database", async () => {
    const cases: Array<Record<string, string>> = [
      {},
      { token: "nope" },
      { token: "'; drop table" },
    ];
    for (const fields of cases) {
      const response = await POST(form(fields));
      expect(response.status).toBe(422);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
