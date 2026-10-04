import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { filterSchema } from "../src/lib/domain";
import { listing } from "./fixtures";

const mocks = vi.hoisted(() => ({ publicClient: vi.fn() }));
vi.mock("../src/lib/server/supabase", () => ({ publicClient: mocks.publicClient }));
vi.mock("../src/lib/server/security", () => ({
  rateLimit: vi.fn(), ipKey: () => "test", fail: (error: unknown) => { throw error; },
  HttpError: class HttpError extends Error {},
}));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../src/components/destination-map", () => ({ TrackDestination: () => createElement("span", null, "Directions") }));
vi.mock("../src/components/tools", () => ({ ShareButton: () => createElement("span", null, "Share") }));
vi.mock("../src/components/visitor-location", () => ({
  useVisitorLocation: () => ({ point: null, busy: false, message: "", request: vi.fn() }),
  UseLocationButton: () => createElement("button", null, "Use my location"),
}));

import { getListing, getListings } from "../src/lib/server/data";
import { GET } from "../src/app/api/bhandaras/route";
import { GET as GETDetail } from "../src/app/api/bhandaras/[slug]/route";
import Detail, { generateMetadata } from "../src/app/bhandaras/[slug]/page";
import MapPage from "../src/app/map/page";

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
const rawRow = { ...listing, description: rawDescription };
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
  const search = await getListings(filterSchema.parse({}));
  expectPublic(search.items);
  expect(search.items[0]).toMatchObject({ title: listing.title, address: listing.address,
    category: listing.category, recurring: listing.recurring });
});

it("keeps audit metadata out of the public API, detail page, metadata, and map page", async () => {
  const response = await GET(new Request("http://localhost/api/bhandaras"));
  expect(response.status).toBe(200);
  expectPublic(await response.json());
  const params = Promise.resolve({ slug: listing.slug });
  const detailResponse = await GETDetail(new Request(`http://localhost/api/bhandaras/${listing.slug}`), { params });
  expect(detailResponse.status).toBe(200);
  expectPublic(await detailResponse.json());
  const metadata = await generateMetadata({ params });
  expectPublic(metadata);
  const html = renderToStaticMarkup(await Detail({ params }));
  expectPublic(html);
  const mapHtml = renderToStaticMarkup(await MapPage({ searchParams: Promise.resolve({}) }));
  for (const label of labels) expect(mapHtml).not.toContain(label);
  expect(mapHtml).toContain(listing.title);
  expect(mapHtml).toContain('action="/map"');
  expect(mapHtml).toContain("Map of 1 meal locations");
  expect(mapHtml).not.toContain('value="nsut-main" selected=""');
});
