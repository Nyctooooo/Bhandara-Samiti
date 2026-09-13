import { filterSchema } from "@/lib/domain";
import { getListings } from "@/lib/server/data";
import { fail, HttpError, ipKey, rateLimit } from "@/lib/server/security";
export async function GET(request: Request) {
  try {
    const filters = filterSchema.parse(
      Object.fromEntries(
        [...new URL(request.url).searchParams].filter(([, v]) => v !== ""),
      ),
    );
    await rateLimit("public-search", ipKey(request), 60, 60);
    const result = await getListings(filters);
    if (result.unavailable)
      throw new HttpError(503, "Nearby listings are temporarily unavailable.");
    return Response.json(
      { items: result.items, hasMore: result.hasMore, page: filters.page },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return fail(error);
  }
}
