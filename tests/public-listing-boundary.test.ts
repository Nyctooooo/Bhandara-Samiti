import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { filterSchema } from "../src/lib/domain";
import { listing } from "./fixtures";

const mocks = vi.hoisted(() => ({ publicClient: vi.fn() }));
vi.mock("../src/lib/server/supabase", () => ({
  publicClient: mocks.publicClient,
  origin: () => "https://example.test",
}));
vi.mock("../src/lib/server/security", () => ({
  rateLimit: vi.fn(), ipKey: () => "test", fail: (error: unknown) => { throw error; },
  HttpError: class HttpError extends Error {},
}));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../src/components/destination-map", () => ({ TrackDestination: () => createElement("span", null, "Directions") }));
vi.mock("../src/components/tools", () => ({ ShareButton: () => createElement("span", null, "Share"), WhatsAppShare: () => createElement("span", null, "WhatsApp") }));
vi.mock("../src/components/visitor-location", () => ({
  useVisitorLocation: () => ({ point: null, busy: false, message: "", request: vi.fn() }),
  UseLocationButton: () => createElement("button", null, "Use my location"),
}));

import { getListing, getListings, getPublicImages } from "../src/lib/server/data";
import { GET } from "../src/app/api/bhandaras/route";
import { GET as GETDetail } from "../src/app/api/bhandaras/[slug]/route";
import Detail, { generateMetadata } from "../src/app/bhandaras/[slug]/page";
import MapPage from "../src/app/map/page";
import { Finder } from "../src/components/finder";
import { ListingCard } from "../src/components/listing-card";

const rawDescription = [
  "Workbook record: REL01",
  "Serving: 12:00–15:00",
  "Recurrence: Sunday and Wednesday",
  "Price (INR): 0",
  "Evidence type: Official page",
  "Evidence date/freshness: 2026-10-01",
  "Unverified fields/limitations: Vendor not confirmed",
  "Source locator: Programme page 2",
  "Web checked on: 2026-10-01",
  "Source URLs: https://example.test/private-source",
].join("\n");
const rawRow = { ...listing, campus: "other" as const, description: rawDescription,
  latitude: 28.557163, longitude: 77.163665 };
const labels = ["Workbook record:", "Evidence type:", "Evidence date/freshness:",
  "Unverified fields/limitations:", "Source locator:", "Web checked on:", "Source URLs:",
  "https://example.test/private-source"];

function expectPublic(value: unknown) {
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  for (const label of labels) expect(serialized).not.toContain(label);
  expect(serialized).toContain("Serving: 12:00–15:00");
}

beforeEach(() => {
  mocks.publicClient.mockReturnValue({
    rpc: async () => ({ data: [rawRow], error: null }),
    from: (table: string) => ({
      select() { return this; }, eq() { return this; },
      maybeSingle: async () => ({ data: rawRow, error: null }),
      limit: async () => ({ data: table === "public_images" ? [] : [rawRow], error: null }),
      range: async () => ({ data: table === "public_bhandaras" ? [rawRow] : [], error: null }),
    }),
  });
});

it("sanitizes listing and search/map data before returning it from the public server adapter", async () => {
  const detail = await getListing(listing.slug);
  expectPublic(detail.item);
  expect(detail.item).toMatchObject({ latitude: null, longitude: null });
  const search = await getListings(filterSchema.parse({}));
  expectPublic(search.items);
  expect(search.items[0]).toMatchObject({ latitude: null, longitude: null });
  expect(search.items[0]).toMatchObject({ title: listing.title, address: listing.address,
    category: listing.category, recurring: listing.recurring });
  const card = renderToStaticMarkup(createElement(ListingCard, { item: search.items[0] }));
  for (const label of labels) expect(card).not.toContain(label);
  expect(card).toContain("PRICE / FREE");
});

it("returns all 59 eligible public listings without a first-page cutoff", async () => {
  const rows = Array.from({ length: 59 }, (_, index) => ({
    ...rawRow, id: `meal-${index}`, slug: `meal-${index}`, title: `Meal ${index}`,
  }));
  mocks.publicClient.mockReturnValue({
    from: () => ({
      select() { return this; },
      range: async (start: number, end: number) => ({ data: rows.slice(start, end + 1), error: null }),
    }),
  });
  const result = await getListings(filterSchema.parse({}));
  expect(result.unavailable).toBe(false);
  expect(result.items).toHaveLength(59);
  expect(new Set(result.items.map((item) => item.id)).size).toBe(59);
  for (const item of result.items) expectPublic(item);
});

it("shows a useful empty state without inventing a nearby result", async () => {
  mocks.publicClient.mockReturnValue({
    from: () => ({ select() { return this; }, range: async () => ({ data: [], error: null }) }),
  });
  const result = await getListings(filterSchema.parse({ q: "no such meal" }));
  expect(result).toMatchObject({ items: [], unavailable: false });
  const listHtml = renderToStaticMarkup(await Finder({ filters: filterSchema.parse({ q: "no such meal" }) }));
  expect(listHtml).toContain("No meals match these filters");
  const directoryHtml = renderToStaticMarkup(await MapPage({ searchParams: Promise.resolve({ q: "no such meal" }) }));
  expect(directoryHtml).toContain("No meals match these filters");
});

it("reports a failed public data request as unavailable rather than an empty search", async () => {
  mocks.publicClient.mockReturnValue({
    from: () => ({ select() { return this; }, range: async () => ({ data: null, error: { message: "network failure" } }) }),
  });
  const result = await getListings(filterSchema.parse({}));
  expect(result).toMatchObject({ items: [], unavailable: true });
  const html = renderToStaticMarkup(await Finder({ filters: filterSchema.parse({}) }));
  expect(html).toContain("Meal listings are temporarily unavailable.");
  expect(html).not.toContain("No meals match just yet.");
});

it("keeps the listing visible when its optional image lookup fails", async () => {
  mocks.publicClient.mockReturnValue({
    from: (table: string) => ({
      select() { return this; }, eq() { return this; },
      maybeSingle: async () => ({ data: rawRow, error: null }),
      limit: async () => {
        if (table === "public_images") throw new Error("media network unavailable");
        return { data: [], error: null };
      },
    }),
  });
  expect(await getPublicImages(rawRow.id)).toEqual([]);
  const html = renderToStaticMarkup(await Detail({ params: Promise.resolve({ slug: listing.slug }) }));
  expect(html).toContain(listing.title);
  expectPublic(html);
});

it("keeps audit metadata out of the public API, detail page, metadata, and map page", async () => {
  const response = await GET(new Request("http://localhost/api/bhandaras"));
  expect(response.status).toBe(200);
  const searchBody = await response.json();
  expectPublic(searchBody);
  expect(searchBody.items[0]).toMatchObject({ latitude: null, longitude: null });
  const params = Promise.resolve({ slug: listing.slug });
  const detailResponse = await GETDetail(new Request(`http://localhost/api/bhandaras/${listing.slug}`), { params });
  expect(detailResponse.status).toBe(200);
  const detailBody = await detailResponse.json();
  expectPublic(detailBody);
  expect(detailBody.item).toMatchObject({ latitude: null, longitude: null });
  const metadata = await generateMetadata({ params });
  expectPublic(metadata);
  const html = renderToStaticMarkup(await Detail({ params }));
  expectPublic(html);
  expect(html).toContain("<dt>Price</dt><dd>FREE</dd>");
  const mapHtml = renderToStaticMarkup(await MapPage({ searchParams: Promise.resolve({}) }));
  for (const label of labels) expect(mapHtml).not.toContain(label);
  expect(mapHtml).toContain(listing.title);
  expect(mapHtml).toContain('action="/map"');
  expect(mapHtml).toContain("not a venue pin");
  expect(mapHtml).toContain('class="area-map"');
  expect(mapHtml).not.toContain("discovery-map");
  expect(mapHtml).toContain("Scheduled now is not live verification");
  expect(mapHtml).not.toContain('value="nsut-main" selected=""');
  // The working filter is the neighbourhood, because every listing is campus
  // "other"; a campus URL from an older link must not break the page.
  const campusMapHtml = renderToStaticMarkup(await MapPage({ searchParams: Promise.resolve({ campus: "dtu" }) }));
  expect(campusMapHtml).toContain('name="area"');
  expect(campusMapHtml).toContain('value="dtu"');
  const areaMapHtml = renderToStaticMarkup(await MapPage({ searchParams: Promise.resolve({ area: "Dwarka" }) }));
  expect(areaMapHtml).toContain("Every approved meal written in Dwarka");
  const campusListHtml = renderToStaticMarkup(await Finder({ filters: filterSchema.parse({ campus: "dtu" }) }));
  expect(campusListHtml).toContain(listing.title);
  expect(campusListHtml).toContain("All Delhi");
});
