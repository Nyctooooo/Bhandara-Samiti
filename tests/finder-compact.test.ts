import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { filterSchema } from "../src/lib/domain";
import { listing } from "./fixtures";

const mocks = vi.hoisted(() => ({ getListings: vi.fn(), results: vi.fn() }));
vi.mock("../src/lib/server/data", () => ({
  getListings: mocks.getListings,
  getAreas: async () => ["Dwarka"],
}));
vi.mock("../src/components/discovery-results", () => ({
  DiscoveryResults: (props: unknown) => {
    mocks.results(props);
    return null;
  },
}));

import { Finder } from "../src/components/finder";

it("sends only displayed cards to the compact home results while retaining the full directory", async () => {
  const items = Array.from({ length: 5 }, (_, index) => ({
    ...listing, id: `meal-${index}`, slug: `meal-${index}`, title: `Meal ${index}`,
  }));
  mocks.getListings.mockResolvedValue({ items, checkedAt: "2026-10-17T00:00:00Z", unavailable: false });
  renderToStaticMarkup(createElement("div", null, await Finder({ filters: filterSchema.parse({}), compact: true })));
  expect(mocks.results.mock.lastCall?.[0].items).toEqual(items.slice(0, 3));
  renderToStaticMarkup(createElement("div", null, await Finder({ filters: filterSchema.parse({}) })));
  expect(mocks.results.mock.lastCall?.[0].items).toEqual(items);
});
