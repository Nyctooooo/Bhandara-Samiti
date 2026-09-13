import { contactSchema, reportSchema } from "@/lib/domain";
import { z } from "zod";
import { serviceClient } from "@/lib/server/supabase";
import {
  assertOrigin,
  fail,
  HttpError,
  ipKey,
  jsonBody,
  rateLimit,
  turnstile,
} from "@/lib/server/security";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  try {
    assertOrigin(request);
    const { kind } = await params;
    if (!["contact", "report"].includes(kind))
      throw new HttpError(404, "Not found.");
    const envelope = z
      .strictObject({
        payload: kind === "contact" ? contactSchema : reportSchema,
        token: z.string().max(2048),
        website: z.string().max(200).optional(),
      })
      .parse(await jsonBody(request));
    if (envelope.website)
      throw new HttpError(422, "Could not verify this request.");
    await rateLimit(kind, ipKey(request), kind === "contact" ? 4 : 8, 3600);
    await turnstile(envelope.token, kind);
    const { error } = await serviceClient().rpc("accept_public_message", {
      kind,
      payload: envelope.payload,
    });
    if (error)
      throw new HttpError(
        422,
        "We couldn’t save your message. Check the details and try again.",
      );
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
