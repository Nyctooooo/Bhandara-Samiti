import { z } from "zod";
import { sessionClient } from "@/lib/server/supabase";
import { adminMfa } from "@/lib/server/admin-auth";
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
      if (error) {
        console.warn("[auth] signInWithOtp failed", {
          status: error.status,
        });
        throw new HttpError(
          503,
          "Could not send a code right now. Please try again later.",
        );
      }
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
    // Legacy clients use the same password-gated MFA implementation.
    return await adminMfa(
      input.action,
      input.action === "mfa-verify" ? input.factorId : undefined,
      input.action === "mfa-verify" ? input.code : undefined,
    );
  } catch (error) {
    return fail(error);
  }
}
