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
    password: z.string().min(1).max(1024),
    token: z.string().max(2048),
  }),
  z.strictObject({ action: z.literal("logout") }),
  z.strictObject({
    action: z.literal("mfa-enroll"),
    destination: z.enum(["/samiti-hq", "/moderation"]).default("/samiti-hq"),
  }),
  z.strictObject({
    action: z.literal("mfa-verify"),
    factorId: z.uuid(),
    code: z.string().regex(/^\d{6}$/),
    destination: z.enum(["/samiti-hq", "/moderation"]).default("/samiti-hq"),
  }),
]);
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const input = schema.parse(await jsonBody(request));
    if (input.action === "logout") {
      const db = await sessionClient();
      const { error } = await db.auth.signOut({ scope: "global" });
      if (error) throw new HttpError(503, "Could not sign out. Try again.");
      return Response.json({ ok: true });
    }
    await rateLimit(
      "admin-auth:" + input.action,
      ipKey(request),
      input.action === "login" ? 8 : 20,
      600,
    );
    if (input.action !== "login")
      return await adminMfa(
        input.action,
        input.action === "mfa-verify" ? input.factorId : undefined,
        input.action === "mfa-verify" ? input.code : undefined,
        input.destination,
      );
    await rateLimit("admin-login-email", input.email.toLowerCase(), 5, 600);
    await turnstile(input.token, "admin_login");
    const db = await sessionClient();
    const result = await db.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });
    if (result.error)
      throw new HttpError(
        401,
        "Sign-in failed. Check your email and password.",
      );
    try {
      const checked = await db.auth.getUser();
      if (
        checked.error ||
        !checked.data.user ||
        checked.data.user.id !== result.data.user?.id
      )
        throw new HttpError(401, "Sign-in could not be verified. Try again.");
      const access = await db.rpc("my_access");
      if (access.error || !access.data)
        throw new HttpError(
          503,
          "Admin access is being connected. Please try again later.",
        );
      if (!access.data.adminEligible)
        throw new HttpError(
          403,
          "This account cannot enter the admin console. Use the contributor workspace.",
        );
      if (!access.data.adminPassword || !access.data.sessionActive)
        throw new HttpError(
          403,
          "A current password session is required. Sign in again.",
        );
      const logged = await db.rpc("record_auth_event", {
        event_name: "ADMIN_PASSWORD_VERIFIED",
      });
      if (logged.error)
        throw new HttpError(503, "Sign-in could not be recorded. Try again.");
      return Response.json({ ok: true, next: access.data.role === "moderator" ? "/moderation/mfa" : "/samiti-hq/mfa", mfaRequired: true });
    } catch (error) {
      // Discard only the new unauthorized session; do not sign out unrelated devices.
      const signedOut = await db.auth.signOut({ scope: "local" });
      if (signedOut.error)
        throw new HttpError(
          503,
          "Sign-in was denied. Session cleanup could not be confirmed; reload before trying again.",
        );
      throw error;
    }
  } catch (error) {
    return fail(error);
  }
}
