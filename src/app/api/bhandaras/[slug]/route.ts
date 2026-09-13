import { getListing } from "@/lib/server/data";
import { fail, HttpError, ipKey, rateLimit } from "@/lib/server/security";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    await rateLimit("public-details", ipKey(request), 120, 60);
    const { item, unavailable } = await getListing((await params).slug);
    if (unavailable) throw new HttpError(503, "Listing unavailable.");
    if (!item) throw new HttpError(404, "Listing not found.");
    return Response.json(
      { item },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return fail(error);
  }
}
