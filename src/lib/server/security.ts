import "server-only";
import { createHmac } from "node:crypto";
import { z } from "zod";
import { origin, serviceClient } from "./supabase";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function assertOrigin(request: Request) {
  if (
    request.headers.get("origin") !== origin() ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    throw new HttpError(
      403,
      "This request could not be verified. Reload and try again.",
    );
}
export function ipKey(request: Request) {
  // Production ingress must strip/overwrite this header and block direct origin access.
  const ip =
    process.env.NODE_ENV !== "production"
      ? "local"
      : process.env.TRUSTED_PROXY === "vercel"
        ? request.headers.get("x-vercel-forwarded-for")
        : process.env.TRUSTED_PROXY === "cloudflare"
        ? request.headers.get("cf-connecting-ip")
        : process.env.TRUSTED_PROXY === "nginx"
          ? request.headers.get("x-real-ip")
          : null;
  if (!ip) throw new HttpError(503, "Request verification is unavailable.");
  return ip;
}
export async function rateLimit(
  scope: string,
  identifier: string,
  maximum: number,
  seconds: number,
) {
  const salt = process.env.RATE_LIMIT_SALT;
  if (!salt)
    throw new HttpError(
      503,
      "This service is being connected. Please try again later.",
    );
  const key = createHmac("sha256", salt)
    .update(`${scope}:${identifier}`)
    .digest("hex");
  const { data, error } = await serviceClient().rpc("consume_rate_limit", {
    key,
    maximum,
    seconds,
  });
  if (error) throw new HttpError(503, "Please try again later.");
  if (!data)
    throw new HttpError(
      429,
      "Too many attempts. Please wait before trying again.",
    );
}
export async function turnstile(token: unknown, action: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret)
    throw new HttpError(
      503,
      "Verification is being connected. Please try again later.",
    );
  if (typeof token !== "string" || !token || token.length > 2048)
    throw new HttpError(422, "Please complete the verification.");
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
    },
  );
  const data = await response.json();
  if (
    !data.success ||
    data.hostname !== new URL(origin()).hostname ||
    data.action !== action
  )
    throw new HttpError(422, "Verification expired. Please try again.");
}
export async function jsonBody(request: Request, max = 16000) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new HttpError(415, "JSON required.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "Request body required.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, "Request too large.");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new HttpError(400, "Invalid request.");
  }
}
export function fail(error: unknown) {
  if (error instanceof z.ZodError)
    return Response.json(
      {
        error: "Please check the highlighted fields.",
        fields: Object.fromEntries(
          error.issues.map((i) => [i.path.join("."), i.message]),
        ),
      },
      { status: 422 },
    );
  if (error instanceof HttpError)
    return Response.json(
      { error: error.message },
      {
        status: error.status,
        headers: error.status === 429 ? { "Retry-After": "60" } : {},
      },
    );
  if (error instanceof Error && error.message === "SERVICE_UNAVAILABLE")
    return Response.json(
      { error: "This service is being connected. Please try again later." },
      { status: 503 },
    );
  console.error(
    JSON.stringify({
      event: "request_failed",
      type: error instanceof Error ? error.name : "unknown",
    }),
  );
  return Response.json(
    { error: "We could not complete that request. Please try again." },
    { status: 500 },
  );
}
