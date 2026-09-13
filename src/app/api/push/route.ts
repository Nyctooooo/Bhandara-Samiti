import { pushCommandSchema } from "@/lib/push";
import { identity, serviceClient } from "@/lib/server/supabase";
import {
  assertOrigin,
  fail,
  HttpError,
  jsonBody,
  rateLimit,
} from "@/lib/server/security";
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const who = await identity();
    if (!who) throw new HttpError(401, "Sign in to manage alerts.");
    const input = pushCommandSchema.parse(await jsonBody(request));
    await rateLimit("push", who.user.id, 10, 600);
    if (
      !process.env.VAPID_PRIVATE_KEY ||
      !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    )
      throw new HttpError(
        503,
        "Device notifications will be available soon. Your in-app alerts still work.",
      );
    const db = serviceClient();
    const result =
      input.action === "subscribe"
        ? await db.rpc("save_push", {
            actor: who.user.id,
            subscription: input.subscription,
          })
        : await db.rpc("remove_push", {
            actor: who.user.id,
            endpoint: input.endpoint,
          });
    if (result.error) throw new HttpError(422, "Could not save this device.");
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
