import {
  contactSchema,
  moderatorApplicationSchema,
  reportSchema,
} from "@/lib/domain";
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
    if (!["contact", "report", "moderator-application"].includes(kind))
      throw new HttpError(404, "Not found.");
    const payloadSchema =
      kind === "contact"
        ? contactSchema
        : kind === "report"
          ? reportSchema
          : moderatorApplicationSchema;
    const envelope = z
      .strictObject({
        payload: payloadSchema,
        token: z.string().max(2048),
        website: z.string().max(200).optional(),
      })
      .parse(await jsonBody(request));
    if (envelope.website)
      throw new HttpError(422, "Could not verify this request.");
    await rateLimit(
      kind,
      ipKey(request),
      kind === "contact" ? 4 : kind === "report" ? 8 : 3,
      3600,
    );
    await turnstile(envelope.token, kind);
    const { error } =
      kind === "moderator-application"
        ? await serviceClient().rpc("submit_moderator_application", {
            payload: envelope.payload,
          })
        : await serviceClient().rpc("accept_public_message", {
            kind,
            payload: envelope.payload,
          });
    if (error)
      throw new HttpError(
        error.code === "23505" ? 409 : 422,
          error.code === "23505"
            ? "An application from this email is already pending."
            : kind === "moderator-application"
              ? "We couldn’t save your application. Check the details and try again."
              : "We couldn’t save your message. Check the details and try again.",
      );
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
