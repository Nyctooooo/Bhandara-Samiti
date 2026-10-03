import "server-only";
import { identity, sessionClient } from "./supabase";
import { HttpError, rateLimit } from "./security";

export async function adminMfa(
  action: "mfa-enroll" | "mfa-verify",
  factorId?: string,
  code?: string,
  destination: "/samiti-hq" | "/moderation" = "/samiti-hq",
) {
  const who = await identity();
  if (!who) throw new HttpError(401, "Sign in to the admin console first.");
  if (
    !who.access?.adminEligible ||
    !who.access.adminPassword ||
    !who.access.sessionActive
  )
    throw new HttpError(403, "A current admin password sign-in is required.");
  await rateLimit("admin-mfa", who.user.id, 10, 600);
  const db = await sessionClient();
  const session = await db.auth.getSession();
  const assurance = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (session.error || !session.data.session || assurance.error) {
    throw new HttpError(401, "Your admin session could not be read. Sign in again.");
  }
  if (action === "mfa-enroll" && assurance.data.currentLevel !== "aal1") {
    throw new HttpError(409, "Authenticator setup must start from a password session.");
  }
  const factors = await db.auth.mfa.listFactors();
  if (factors.error) {
    throw new HttpError(
      503,
      "Authenticator verification is unavailable. Try again.",
    );
  }
  const unverifiedFactors = factors.data.all.filter((f) => f.status === "unverified");
  if (action === "mfa-enroll") {
    const verified = factors.data.totp.find((f) => f.status === "verified");
    if (verified)
      return Response.json({ ok: true, factorId: verified.id, enrolled: true });
    for (const factor of unverifiedFactors.filter((f) => f.factor_type === "totp")) {
      const removed = await db.auth.mfa.unenroll({ factorId: factor.id });
      if (removed.error)
        throw new HttpError(
          503,
          "Could not refresh authenticator setup. Try again.",
        );
    }
    const { data, error } = await db.auth.mfa.enroll({
      factorType: "totp",
      issuer: "Bhandara Samiti",
      friendlyName: "Admin authenticator",
    });
    if (error)
      throw new HttpError(
        422,
        "Could not set up your authenticator. Try again.",
      );
    return Response.json({
      ok: true,
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
      enrolled: false,
    });
  }
  // Do not accept a phone/other factor ID just because it can elevate AAL.
  if (
    !factorId ||
    !code ||
    !factors.data.all.some((f) => f.factor_type === "totp" && f.id === factorId)
  )
    throw new HttpError(422, "Choose your admin authenticator and try again.");
  const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code });
  if (error)
    throw new HttpError(422, "That authenticator code is invalid or expired.");
  const access = await db.rpc("my_access");
  const ownerReverified = access.data?.role === "owner"
    && access.data.adminEligible
    && access.data.adminPassword
    && access.data.sessionActive;
  if (access.error || !(access.data?.admin || access.data?.moderator || ownerReverified))
    throw new HttpError(
      403,
      "Admin verification could not be completed. Sign in again.",
    );
  const logged = await db.rpc("record_auth_event", {
    event_name: "ADMIN_MFA_VERIFIED",
  });
  if (logged.error)
    throw new HttpError(503, "Verification could not be recorded. Try again.");
  const next =
    destination === "/moderation"
      ? "/moderation"
      : access.data.admin || ownerReverified
        ? "/samiti-hq"
        : "/moderation";
  return Response.json({ ok: true, next });
}
