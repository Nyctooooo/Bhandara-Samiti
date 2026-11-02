import { describe, expect, it, vi, beforeEach } from "vitest";
import { POST } from "../src/app/api/confirm/route";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("../src/lib/server/supabase", () => ({
  publicClient: () => ({ rpc: mocks.rpc }),
  origin: () => "https://example.test",
}));

const token = "0f8fad5b-d9cb-469f-a165-70867728950e";

function form(fields: Record<string, string>) {
  return new Request("https://example.test/api/confirm", {
    method: "POST",
    body: new URLSearchParams(fields),
  });
}

beforeEach(() => {
  mocks.rpc.mockReset();
  mocks.rpc.mockResolvedValue({ data: "atal-canteen", error: null });
});

describe("confirmation endpoint", () => {
  it("records a serving confirmation and redirects back to the page", async () => {
    const response = await POST(form({ token, response: "serving" }));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      `https://example.test/confirm/${token}?done=serving`,
    );
    expect(mocks.rpc).toHaveBeenCalledWith("confirm_serving_via_link", {
      link_token: token,
      ended: false,
    });
  });

  it("records a not-serving answer as ended", async () => {
    await POST(form({ token, response: "not_serving" }));
    expect(mocks.rpc).toHaveBeenCalledWith("confirm_serving_via_link", {
      link_token: token,
      ended: true,
    });
  });

  it("reports a rejected confirmation without leaking the database error", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "expired" } });
    const response = await POST(form({ token, response: "serving" }));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      `https://example.test/confirm/${token}?error=1`,
    );
  });

  it("rejects a missing or malformed token before touching the database", async () => {
    const cases: Array<Record<string, string>> = [
      { response: "serving" },
      { token: "nope", response: "serving" },
      { token, response: "maybe" },
      { token },
    ];
    for (const fields of cases) {
      const response = await POST(form(fields));
      expect(response.status).toBe(422);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects a request without a form body", async () => {
    const response = await POST(
      new Request("https://example.test/api/confirm", { method: "POST" }),
    );
    expect(response.status).toBe(422);
  });
});
