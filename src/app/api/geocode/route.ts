import { z } from "zod";
import { geocodingProvider } from "@/lib/server/verification-providers";
import { assertOrigin, fail, HttpError, ipKey, jsonBody, rateLimit } from "@/lib/server/security";

const querySchema = z.string().trim().min(1).max(200);
const bodySchema = z.union([
  z.strictObject({ q: querySchema }),
  z.strictObject({ action: z.literal("reverse"), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }),
]);

async function rateLimitGeocoding(request: Request) {
  await rateLimit("geocode", ipKey(request), 30, 60);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    const query = querySchema.parse(url.searchParams.get("q") ?? "");
    await rateLimitGeocoding(request);
    if (!geocodingProvider) throw new HttpError(503, "Geocoding is not configured on this server.");
    const signal = AbortSignal.timeout(8000);
    const results = await geocodingProvider.search(query, signal);
    return Response.json({ results }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return fail(error); }
}

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const body = bodySchema.parse(await jsonBody(request, 1024));
    await rateLimitGeocoding(request);
    if (!geocodingProvider) throw new HttpError(503, "Geocoding is not configured on this server.");
    const signal = AbortSignal.timeout(8000);
    if ("action" in body) {
      if (!geocodingProvider.reverse) throw new HttpError(503, "Reverse geocoding is not available for this provider.");
      const result = await geocodingProvider.reverse(body.latitude, body.longitude, signal);
      return Response.json({ result }, { headers: { "Cache-Control": "no-store" } });
    }
    const results = await geocodingProvider.search(body.q, signal);
    return Response.json({ results }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return fail(error); }
}
