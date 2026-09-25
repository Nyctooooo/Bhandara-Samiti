import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  rate: vi.fn(),
  captcha: vi.fn(),
}));

vi.mock("../src/lib/server/supabase", () => ({
  origin: () => "http://localhost:3000",
  serviceClient: () => ({ rpc: mocks.rpc }),
}));
vi.mock("../src/lib/server/security", async () => {
  const actual = await vi.importActual<typeof import("../src/lib/server/security")>(
    "../src/lib/server/security",
  );
  return { ...actual, rateLimit: mocks.rate, turnstile: mocks.captcha };
});

import { moderatorApplicationSchema } from "../src/lib/domain";
import { POST } from "../src/app/api/public/[kind]/route";

const payload = {
  full_name: "Community Volunteer",
  email: "volunteer@example.test",
  city_area: "Dwarka",
  about: "I help coordinate a local community kitchen and its volunteers.",
  motivation: "I want to help Bhandara Samiti keep information accurate and useful.",
  management_help: "I can review submissions carefully and coordinate follow-ups.",
  weekly_availability: "3-5",
  languages: "Hindi, English",
  experience: "Community event coordination.",
  additional_info: "Available on weekday evenings.",
  acknowledged_private_information: true,
  acknowledged_confidentiality: true,
  acknowledged_revocation: true,
  acknowledgement_version: "2026-09-16",
};

const request = (body: unknown, origin = "http://localhost:3000") =>
  new Request("http://localhost:3000/api/public/moderator-application", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.rate.mockResolvedValue(undefined);
  mocks.captcha.mockResolvedValue(undefined);
  mocks.rpc.mockResolvedValue({ data: null, error: null });
});

describe("public moderator application endpoint", () => {
  it("accepts a valid application through the constrained RPC", async () => {
    const response = await POST(
      request({ payload, token: "turnstile-token", website: "" }),
      { params: Promise.resolve({ kind: "moderator-application" }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.rate).toHaveBeenCalledWith("moderator-application", "local", 3, 3600);
    expect(mocks.captcha).toHaveBeenCalledWith("turnstile-token", "moderator-application");
    expect(mocks.rpc).toHaveBeenCalledWith("submit_moderator_application", { payload });
  });

  it("rejects missing fields, invalid email and missing acknowledgements", async () => {
    for (const invalid of [
      { ...payload, full_name: "" },
      { ...payload, email: "not-an-email" },
      { ...payload, acknowledged_confidentiality: false },
      { ...payload, weekly_availability: "every day" },
      { ...payload, acknowledgement_version: "old" },
    ]) {
      const response = await POST(
        request({ payload: invalid, token: "turnstile-token" }),
        { params: Promise.resolve({ kind: "moderator-application" }) },
      );
      expect(response.status).toBe(422);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects Turnstile and honeypot fields inside the strict payload", async () => {
    for (const extra of [{ "cf-turnstile-response": "token" }, { website: "spam" }]) {
      const response = await POST(request({ payload: { ...payload, ...extra }, token: "token" }), { params: Promise.resolve({ kind: "moderator-application" }) });
      expect(response.status).toBe(422);
      expect(await response.json()).toMatchObject({ fields: { payload: expect.any(String) } });
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("accepts empty optional answers and reports the exact invalid field", async () => {
    expect(moderatorApplicationSchema.safeParse({ ...payload, experience: "", additional_info: "" }).success).toBe(true);
    const response = await POST(request({ payload: { ...payload, email: "bad" }, token: "token" }), { params: Promise.resolve({ kind: "moderator-application" }) });
    expect(await response.json()).toMatchObject({ fields: { "payload.email": expect.any(String) } });
  });
  it("preserves honeypot and Turnstile rejection before persistence", async () => {
    const params = { params: Promise.resolve({ kind: "moderator-application" }) };
    expect((await POST(request({ payload, token: "token", website: "spam" }), params)).status).toBe(422);
    expect(mocks.captcha).not.toHaveBeenCalled();
    mocks.captcha.mockRejectedValue(new Error("verification unavailable"));
    expect((await POST(request({ payload, token: "token" }), params)).status).toBe(500);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("returns a clear pending response without leaking provider details", async () => {
    mocks.rpc.mockResolvedValue({ error: { code: "23505", message: "private database detail" } });
    const response = await POST(
      request({ payload, token: "turnstile-token" }),
      { params: Promise.resolve({ kind: "moderator-application" }) },
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "An application from this email is already pending." });
  });

  it("rejects cross-origin submissions before anti-abuse or database work", async () => {
    const response = await POST(
      request({ payload, token: "turnstile-token" }, "https://evil.example"),
      { params: Promise.resolve({ kind: "moderator-application" }) },
    );
    expect(response.status).toBe(403);
    expect(mocks.rate).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
