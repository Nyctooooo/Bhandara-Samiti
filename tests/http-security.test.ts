import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  identity: vi.fn(),
  rate: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock("../src/lib/server/supabase", () => ({
  identity: mocks.identity,
  origin: () => "http://localhost:3000",
  serviceClient: () => ({ rpc: mocks.rpc }),
}));
vi.mock("../src/lib/server/security", async () => {
  const actual = await vi.importActual<
    typeof import("../src/lib/server/security")
  >("../src/lib/server/security");
  return { ...actual, rateLimit: mocks.rate };
});
import { POST } from "../src/app/api/command/route";
import {
  HttpError,
  ipKey,
  jsonBody,
} from "../src/lib/server/security";
const request = (data: unknown, origin = "http://localhost:3000") =>
  new Request("http://localhost:3000/api/command", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.rate.mockResolvedValue(undefined);
  mocks.rpc.mockResolvedValue({ data: null, error: null });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

const ipRequest = (headers: Record<string, string> = {}) =>
  new Request("http://localhost:3000/api/auth", { headers });

describe("Trusted proxy client IP", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
  });

  it("accepts the Vercel-controlled client IP header", () => {
    vi.stubEnv("TRUSTED_PROXY", "vercel");
    expect(
      ipKey(ipRequest({ "x-vercel-forwarded-for": "203.0.113.10" })),
    ).toBe("203.0.113.10");
  });

  it("fails closed when the Vercel header is missing", () => {
    vi.stubEnv("TRUSTED_PROXY", "vercel");
    expect(() => ipKey(ipRequest())).toThrowError(
      new HttpError(503, "Request verification is unavailable."),
    );
  });

  it("fails closed for unsupported or unconfigured proxies", () => {
    for (const proxy of [undefined, "unknown"]) {
      if (proxy === undefined) delete process.env.TRUSTED_PROXY;
      else vi.stubEnv("TRUSTED_PROXY", proxy);
      expect(() => ipKey(ipRequest())).toThrowError(
        new HttpError(503, "Request verification is unavailable."),
      );
    }
  });

  it("preserves Cloudflare and nginx client IP headers", () => {
    vi.stubEnv("TRUSTED_PROXY", "cloudflare");
    expect(
      ipKey(ipRequest({ "cf-connecting-ip": "203.0.113.11" })),
    ).toBe("203.0.113.11");

    vi.stubEnv("TRUSTED_PROXY", "nginx");
    expect(ipKey(ipRequest({ "x-real-ip": "203.0.113.12" }))).toBe(
      "203.0.113.12",
    );
  });
});

describe("Local client IP", () => {
  it("uses the local key outside production", () => {
    vi.stubEnv("NODE_ENV", "test");
    expect(ipKey(ipRequest())).toBe("local");
  });
});

describe("Server transport authorization", () => {
  it("denies anonymous commands before any DB write", async () => {
    mocks.identity.mockResolvedValue(null);
    const r = await POST(
      request({ action: "settings", enabled: false, confirmed: true }),
    );
    expect(r.status).toBe(401);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects cross-origin and missing-origin requests", async () => {
    expect((await POST(request({}, "https://evil.example"))).status).toBe(403);
    expect((await POST(request({}, ""))).status).toBe(403);
    expect(mocks.identity).not.toHaveBeenCalled();
  });
  it("rejects forged admin action from a contributor", async () => {
    mocks.identity.mockResolvedValue({
      user: { id: "member" },
      access: { admin: false, contributor: true },
      db: { rpc: mocks.rpc },
    });
    const r = await POST(
      request({ action: "settings", enabled: false, confirmed: true }),
    );
    expect(r.status).toBe(403);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects unexpected fields rather than mass-assigning them", async () => {
    mocks.identity.mockResolvedValue({
      user: { id: "member" },
      access: { admin: false, contributor: true },
      db: { rpc: mocks.rpc },
    });
    const r = await POST(
      request({ action: "profile", display_name: "Volunteer", is_admin: true }),
    );
    expect(r.status).toBe(422);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("checks contributor verification for submission", async () => {
    mocks.identity.mockResolvedValue({
      user: { id: "member" },
      access: { admin: false, contributor: false },
      db: { rpc: mocks.rpc },
    });
    expect(
      (
        await POST(
          request({
            action: "submit",
            id: "11111111-1111-4111-8111-111111111111",
            version: 1,
          }),
        )
      ).status,
    ).toBe(403);
  });
  it("verified action reaches constrained RPC with validated fields only", async () => {
    mocks.identity.mockResolvedValue({
      user: { id: "member" },
      access: { admin: false, contributor: true },
      db: { rpc: mocks.rpc },
    });
    expect(
      (
        await POST(
          request({
            action: "submit",
            id: "11111111-1111-4111-8111-111111111111",
            version: 1,
          }),
        )
      ).status,
    ).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("submit_bhandara", {
      listing_id: "11111111-1111-4111-8111-111111111111",
      expected_version: 1,
    });
  });
  it("uses the hardened save RPC parameter name for idempotency", async () => {
    mocks.identity.mockResolvedValue({
      user: { id: "member" },
      access: { admin: false, contributor: true },
      db: { rpc: mocks.rpc },
    });
    const payload = {
      title: "Community meal",
      description: "A shared meal for the local community.",
      organizer: "Community kitchen",
      venue: "Main hall",
      address: "12 Main Street",
      locality: "Central",
      city: "Delhi",
      state: "Delhi",
      postal_code: "110001",
      latitude: 28.6139,
      longitude: 77.209,
      campus: "other",
      category: "community-meal",
      starts_at: "2030-09-13T07:00:00.000Z",
      ends_at: "2030-09-13T09:00:00.000Z",
      recurring: false,
      weekdays: [],
      food: "Vegetarian meal",
      access_info: "Free for everyone.",
    };
    const requestId = "11111111-1111-4111-8111-111111111111";
    expect((await POST(request({ action: "save", payload, request_id: requestId }))).status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("save_bhandara", expect.objectContaining({
      p_request_id: requestId,
    }));
    expect(mocks.rpc.mock.calls[0][1]).not.toHaveProperty("request_id");
  });
  it("does not leak database error messages", async () => {
    mocks.identity.mockResolvedValue({
      user: { id: "member" },
      access: { contributor: true },
      db: { rpc: mocks.rpc },
    });
    mocks.rpc.mockResolvedValue({
      error: { code: "23514", message: "Secret connection details" },
    });
    const response = await POST(
      request({ action: "profile", display_name: "Volunteer" }),
    );
    expect(response.status).toBe(422);
    expect(JSON.stringify(await response.json())).not.toContain("Secret");
  });
  it("bounds JSON body bytes even without Content-Length", async () => {
    await expect(
      jsonBody(request({ data: "x".repeat(17000) })),
    ).rejects.toThrow("Request too large");
  });
});
