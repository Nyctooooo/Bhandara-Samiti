import { z } from "zod";
import { identity, sessionClient } from "@/lib/server/supabase";
import {
  assertOrigin,
  fail,
  HttpError,
  ipKey,
  jsonBody,
  rateLimit,
  turnstile,
} from "@/lib/server/security";
const schema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("login"),
    email: z.email().max(254),
    token: z.string().max(2048),
  }),
  z.strictObject({
    action: z.literal("verify"),
    email: z.email().max(254),
    code: z.string().regex(/^\d{6,8}$/),
  }),
  z.strictObject({ action: z.literal("logout") }),
  z.strictObject({ action: z.literal("mfa-enroll") }),
  z.strictObject({
    action: z.literal("mfa-verify"),
    factorId: z.uuid(),
    code: z.string().regex(/^\d{6}$/),
  }),
]);
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const input = schema.parse(await jsonBody(request));
    const db = await sessionClient();
    if (input.action === "logout") {
      const { error } = await db.auth.signOut({ scope: "global" });
      if (error) throw new HttpError(503, "Could not sign out. Try again.");
      return Response.json({ ok: true });
    }
    await rateLimit(
      `auth:${input.action}`,
      ipKey(request),
      input.action === "login" ? 10 : 20,
      600,
    );
    if (input.action === "login") {
      await rateLimit("login-email", input.email.toLowerCase(), 3, 600);
      await turnstile(input.token, "login");
      const { error } = await db.auth.signInWithOtp({
        email: input.email,
        options: { shouldCreateUser: true },
      });
      if (error)
        throw new HttpError(
          503,
          "Could not send a code right now. Please try again later.",
        );
      return Response.json({
        ok: true,
        message: "Check your inbox for a sign-in code.",
      });
    }
    if (input.action === "verify") {
      await rateLimit("otp-email", input.email.toLowerCase(), 8, 600);
      const { error } = await db.auth.verifyOtp({
        email: input.email,
        token: input.code,
        type: "email",
      });
      if (error)
        throw new HttpError(
          422,
          "That code is invalid or expired. Request a new one.",
        );
      await db.rpc("record_auth_event", { event_name: "SIGNED_IN" });
      return Response.json({ ok: true });
    }
    const who = await identity();
    if (!who || !who.access?.adminEligible)
      throw new HttpError(403, "Admin access is required.");
    await rateLimit("mfa", who.user.id, 10, 600);
    if (input.action === "mfa-enroll") {
      const factors = await db.auth.mfa.listFactors();
      if (factors.error) throw new HttpError(503, "MFA is unavailable.");
      const verified = factors.data.totp.find((f) => f.status === "verified");
      if (verified) return Response.json({ ok: true, factorId: verified.id });
      for (const factor of factors.data.all.filter(
        (f) => f.status === "unverified",
      )) {
        await db.auth.mfa.unenroll({ factorId: factor.id });
      }
      const { data, error } = await db.auth.mfa.enroll({
        factorType: "totp",
        issuer: "Bhandara Samiti",
        friendlyName: "Admin authenticator",
      });
      if (error)
        throw new HttpError(422, "Could not enroll your authenticator.");
      return Response.json({
        ok: true,
        factorId: data.id,
        secret: data.totp.secret,
      });
    }
    const { error } = await db.auth.mfa.challengeAndVerify({
      factorId: input.factorId,
      code: input.code,
    });
    if (error) throw new HttpError(422, "That authenticator code is invalid.");
    await db.rpc("record_auth_event", { event_name: "ADMIN_MFA_VERIFIED" });
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
