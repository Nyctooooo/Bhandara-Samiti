import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  identity: vi.fn(),
  rpc: vi.fn(),
  password: vi.fn(),
  otp: vi.fn(),
  verifyOtp: vi.fn(),
  getUser: vi.fn(),
  getSession: vi.fn(),
  mfaAal: vi.fn(),
  signOut: vi.fn(),
  list: vi.fn(),
  enroll: vi.fn(),
  unenroll: vi.fn(),
  verify: vi.fn(),
  rate: vi.fn(),
  captcha: vi.fn(),
}));
vi.mock("../src/lib/server/supabase", () => ({
  identity: m.identity,
  origin: () => "http://localhost:3000",
  sessionClient: async () => ({
    rpc: m.rpc,
    auth: {
      signInWithPassword: m.password,
      signInWithOtp: m.otp,
      verifyOtp: m.verifyOtp,
      getUser: m.getUser,
      getSession: m.getSession,
      signOut: m.signOut,
      mfa: {
        listFactors: m.list,
        getAuthenticatorAssuranceLevel: m.mfaAal,
        enroll: m.enroll,
        unenroll: m.unenroll,
        challengeAndVerify: m.verify,
      },
    },
  }),
}));
vi.mock("../src/lib/server/security", async () => ({
  ...(await vi.importActual<typeof import("../src/lib/server/security")>(
    "../src/lib/server/security",
  )),
  rateLimit: m.rate,
  turnstile: m.captcha,
}));
import { POST } from "../src/app/api/samiti-hq/auth/route";
import { POST as contributor } from "../src/app/api/auth/route";
import { HttpError } from "../src/lib/server/security";
const id = "33333333-3333-4333-8333-333333333333";
const factor = "44444444-4444-4444-8444-444444444444";
const access = {
  adminEligible: true,
  adminPassword: true,
  sessionActive: true,
  admin: false,
};
const login = {
  action: "login",
  email: "admin@example.test",
  password: "synthetic-test-password",
  token: "test-captcha",
};
const req = (body: unknown, origin = "http://localhost:3000") =>
  new Request("http://localhost:3000/api/samiti-hq/auth", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
beforeEach(() => {
  vi.resetAllMocks();
  m.password.mockResolvedValue({ data: { user: { id } }, error: null });
  m.getUser.mockResolvedValue({ data: { user: { id } }, error: null });
  m.rpc.mockImplementation(async (name: string) => ({
    data: name === "my_access" ? access : null,
    error: null,
  }));
  m.identity.mockResolvedValue({ user: { id }, access });
  m.signOut.mockResolvedValue({ error: null });
  m.list.mockResolvedValue({
    data: {
      totp: [{ id: factor, factor_type: "totp", status: "verified" }],
      all: [{ id: factor, factor_type: "totp", status: "verified" }],
    },
    error: null,
  });
  m.verify.mockResolvedValue({ error: null });
  m.unenroll.mockResolvedValue({ error: null });
  m.enroll.mockResolvedValue({
    data: {
      id: factor,
      totp: {
        qr_code: "data:image/svg+xml;utf-8,SYNTHETICQR",
        secret: "SYNTHETICSETUPKEY",
        uri: "otpauth://totp/SYNTHETIC",
      },
    },
    error: null,
  });
  m.getSession.mockResolvedValue({ data: { session: { access_token: "token" } }, error: null });
  m.mfaAal.mockResolvedValue({ data: { currentLevel: "aal1" }, error: null });
  m.otp.mockResolvedValue({ error: null });
  m.verifyOtp.mockResolvedValue({ error: null });
});
describe("Separate admin password authentication", () => {
  it("verifies credentials, server identity and role before requiring MFA", async () => {
    const r = await POST(req(login));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({
      ok: true,
      next: "/samiti-hq/mfa",
      mfaRequired: true,
    });
    expect(m.password).toHaveBeenCalledWith({
      email: login.email,
      password: login.password,
    });
    expect(m.captcha).toHaveBeenCalledWith(login.token, "admin_login");
    expect(m.rpc).toHaveBeenCalledWith("record_auth_event", {
      event_name: "ADMIN_PASSWORD_VERIFIED",
    });
    expect(m.otp).not.toHaveBeenCalled();
  });
  it("wrong credentials never trigger role lookup or leak provider errors", async () => {
    m.password.mockResolvedValue({
      error: { message: "private provider detail" },
    });
    const r = await POST(req(login));
    expect(r.status).toBe(401);
    expect(JSON.stringify(await r.json())).not.toContain("private provider");
    expect(m.rpc).not.toHaveBeenCalled();
  });
  it("valid nonadmin credentials are denied and the newly created session is revoked", async () => {
    m.rpc.mockResolvedValue({
      data: { ...access, adminEligible: false },
      error: null,
    });
    expect((await POST(req(login))).status).toBe(403);
    expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
  it("mismatching server identity is denied and signed out", async () => {
    m.getUser.mockResolvedValue({
      data: { user: { id: "different" } },
      error: null,
    });
    expect((await POST(req(login))).status).toBe(401);
    expect(m.signOut).toHaveBeenCalled();
  });
  it.each(["adminPassword", "sessionActive"])(
    "rejects a missing %s check after password login",
    async (key) => {
      m.rpc.mockResolvedValue({
        data: { ...access, [key]: false },
        error: null,
      });
      expect((await POST(req(login))).status).toBe(403);
      expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
    },
  );
  it("fails closed when access lookup or audit is unavailable", async () => {
    m.rpc.mockResolvedValue({ error: { message: "unavailable" }, data: null });
    expect((await POST(req(login))).status).toBe(503);
    expect(m.signOut).toHaveBeenCalled();
    m.rpc.mockImplementation(async (name) => ({
      data: name === "my_access" ? access : null,
      error: name === "my_access" ? null : {},
    }));
    expect((await POST(req(login))).status).toBe(503);
  });
  it("rejects missing/cross origins and mass-assigned roles", async () => {
    for (const origin of ["", "https://evil.example"])
      expect((await POST(req(login, origin))).status).toBe(403);
    expect((await POST(req({ ...login, role: "admin" }))).status).toBe(422);
    expect(m.password).not.toHaveBeenCalled();
  });
  it("respects rate limiting and CAPTCHA before credentials", async () => {
    m.rate.mockRejectedValueOnce(new HttpError(429, "Wait before retrying."));
    expect((await POST(req(login))).status).toBe(429);
    m.captcha.mockRejectedValueOnce(
      new HttpError(422, "Complete verification."),
    );
    expect((await POST(req(login))).status).toBe(422);
    expect(m.password).not.toHaveBeenCalled();
  });
  it("logout revokes all sessions and reports failure honestly", async () => {
    expect((await POST(req({ action: "logout" }))).status).toBe(200);
    expect(m.signOut).toHaveBeenCalledWith({ scope: "global" });
    m.signOut.mockResolvedValue({ error: {} });
    expect((await POST(req({ action: "logout" }))).status).toBe(503);
  });
});
describe("Mandatory admin TOTP, including legacy endpoint", () => {
  it.each([POST, contributor])(
    "rejects OTP-only admin sessions before factor changes",
    async (handler) => {
      m.identity.mockResolvedValue({
        user: { id },
        access: { ...access, adminPassword: false },
      });
      expect((await handler(req({ action: "mfa-enroll" }))).status).toBe(403);
      expect(m.enroll).not.toHaveBeenCalled();
      expect(m.list).not.toHaveBeenCalled();
    },
  );
  it("rejects anonymous, inactive and expired sessions", async () => {
    m.identity.mockResolvedValue(null);
    expect((await POST(req({ action: "mfa-enroll" }))).status).toBe(401);
    for (const key of ["adminEligible", "sessionActive"]) {
      m.identity.mockResolvedValue({
        user: { id },
        access: { ...access, [key]: false },
      });
      expect((await POST(req({ action: "mfa-enroll" }))).status).toBe(403);
    }
  });
  it("uses an existing authenticator without exposing a setup secret", async () => {
    const r = await POST(req({ action: "mfa-enroll" }));
    expect(await r.json()).toEqual({
      ok: true,
      factorId: factor,
      enrolled: true,
    });
    expect(m.enroll).not.toHaveBeenCalled();
  });
  it("cleans up only unfinished TOTP factors and returns private enrollment material", async () => {
    m.list.mockResolvedValue({
      data: {
        totp: [],
        all: [
          { id: factor, factor_type: "totp", status: "unverified" },
          { id: "phone", factor_type: "phone", status: "unverified" },
        ],
      },
    });
    const r = await POST(req({ action: "mfa-enroll" }));
    expect(r.status).toBe(200);
    expect(m.unenroll).toHaveBeenCalledTimes(1);
    expect(m.unenroll).toHaveBeenCalledWith({ factorId: factor });
    expect((await r.json()).secret).toBe("SYNTHETICSETUPKEY");
  });
  it("accepts verification of a newly enrolled, still unverified TOTP factor", async () => {
    m.list.mockResolvedValue({
      data: {
        totp: [],
        all: [{ id: factor, factor_type: "totp", status: "unverified" }],
      },
    });
    m.rpc.mockResolvedValue({ data: { ...access, admin: true }, error: null });
    const r = await POST(
      req({ action: "mfa-verify", factorId: factor, code: "123456" }),
    );
    expect(r.status).toBe(200);
    expect(m.rpc).toHaveBeenCalledWith("record_auth_event", {
      event_name: "ADMIN_MFA_VERIFIED",
    });
  });
  it("lets an otherwise-valid owner refresh expired workspace MFA and returns to the owner console", async () => {
    m.rpc.mockImplementation(async (name: string) => ({
      data: name === "my_access"
        ? { ...access, admin: false, role: "owner" }
        : null,
      error: null,
    }));
    const r = await POST(req({ action: "mfa-verify", factorId: factor, code: "123456" }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, next: "/samiti-hq" });
    expect(m.rpc).toHaveBeenCalledWith("record_auth_event", { event_name: "ADMIN_MFA_VERIFIED" });
  });
  it("rejects a phone factor even if it could produce AAL2", async () => {
    m.list.mockResolvedValue({
      data: {
        totp: [],
        all: [{ id: factor, factor_type: "phone", status: "verified" }],
      },
    });
    expect(
      (
        await POST(
          req({ action: "mfa-verify", factorId: factor, code: "123456" }),
        )
      ).status,
    ).toBe(422);
    expect(m.verify).not.toHaveBeenCalled();
  });
  it("rejects invalid codes and a failed post-MFA database authorization", async () => {
    m.verify.mockResolvedValueOnce({ error: {} });
    const body = { action: "mfa-verify", factorId: factor, code: "123456" };
    expect((await POST(req(body))).status).toBe(422);
    expect((await POST(req(body))).status).toBe(403);
  });
});
it("keeps contributor email OTP and verification passwordless", async () => {
  expect(
    (
      await contributor(
        req({
          action: "login",
          email: "member@example.test",
          token: "captcha",
        }),
      )
    ).status,
  ).toBe(200);
  expect(m.otp).toHaveBeenCalledWith({
    email: "member@example.test",
    options: { shouldCreateUser: true },
  });
  expect(
    (
      await contributor(
        req({ action: "verify", email: "member@example.test", code: "123456" }),
      )
    ).status,
  ).toBe(200);
  expect(m.verifyOtp).toHaveBeenCalledWith({
    email: "member@example.test",
    token: "123456",
    type: "email",
  });
  expect(m.password).not.toHaveBeenCalled();
});
