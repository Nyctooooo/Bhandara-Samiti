import "server-only";
import { publicClient } from "./supabase";
import { filterListings, type Filters, type Listing } from "../domain";
import { publicListingDescription } from "../public-description";

function publicListing(row: Listing): Listing {
  return {
    ...row,
    description: publicListingDescription(row.description),
    // There is no per-listing venue-coordinate verification in the public model.
    // Keep stored coordinates intact for staff, but do not send them to visitors.
    latitude: null,
    longitude: null,
  };
}
export async function getListings(
  f: Filters,
): Promise<{ items: Listing[]; hasMore: boolean; unavailable: boolean; checkedAt: string }> {
  try {
    const db = publicClient();
    const rows: Listing[] = [];
    const batchSize = 500;
    for (let start = 0; ; start += batchSize) {
      const { data, error } = await db.from("public_bhandaras")
        .select("*").range(start, start + batchSize - 1);
      if (error) throw error;
      rows.push(...((data ?? []) as Listing[]).map(publicListing));
      if (!data || data.length < batchSize) break;
    }
    const checkedAt = new Date();
    return {
      items: filterListings(rows, f, checkedAt),
      hasMore: false,
      unavailable: false,
      checkedAt: checkedAt.toISOString(),
    };
  } catch {
    return { items: [], hasMore: false, unavailable: true, checkedAt: new Date().toISOString() };
  }
}
// Legacy rows keep "meal-<uuid>" slugs; new rows get a readable slug such as
// "atal-canteen-trilokpuri-8f140d". Both shapes are accepted here.
const listingSlug = /^(?:meal-[0-9a-f-]{36}|[a-z0-9]+(?:-[a-z0-9]+)*)$/;
export async function getListing(slug: string) {
  if (slug.length > 80 || !listingSlug.test(slug))
    return { item: null, unavailable: false };
  try {
    const { data, error } = await publicClient()
      .from("public_bhandaras")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    return { item: data ? publicListing(data as Listing) : null, unavailable: false };
  } catch {
    return { item: null, unavailable: true };
  }
}

export async function getPublicImages(listingId: string) {
  try {
    const { data, error } = await publicClient()
      .from("public_images")
      .select("id,alt")
      .eq("bhandara_id", listingId)
      .limit(5);
    if (error) return [];
    return (data ?? []).filter((image) =>
      typeof image.id === "string" && typeof image.alt === "string");
  } catch {
    // Images are optional; a media lookup must not take down the listing.
    return [];
  }
}
