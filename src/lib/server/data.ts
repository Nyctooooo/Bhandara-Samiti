import "server-only";
import { publicClient } from "./supabase";
import { type Filters, type Listing } from "../domain";
import { publicListingDescription } from "../public-description";

function publicListing(row: Listing): Listing {
  return { ...row, description: publicListingDescription(row.description) };
}
export async function getListings(
  f: Filters,
): Promise<{ items: Listing[]; hasMore: boolean; unavailable: boolean }> {
  try {
    const { data, error } = await publicClient().rpc("search_bhandaras", {
      query: f.q,
      area: f.campus ?? null,
      timing: f.when,
      food_category: f.category ?? null,
      regular_only: f.regular === "true",
      on_date: f.date ?? null,
      lat: f.lat ?? null,
      lng: f.lng ?? null,
      radius: f.radius,
      page_number: f.page,
    });
    if (error) throw error;
    const rows = ((data ?? []) as Listing[]).map(publicListing);
    return {
      items: rows.slice(0, 12),
      hasMore: rows.length > 12,
      unavailable: false,
    };
  } catch {
    return { items: [], hasMore: false, unavailable: true };
  }
}
export async function getListing(slug: string) {
  if (!/^meal-[0-9a-f-]{36}$/.test(slug))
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
