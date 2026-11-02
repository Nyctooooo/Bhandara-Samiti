import { describe, expect, it } from "vitest";
import { filterListings, filterSchema } from "../src/lib/domain";
import { listing } from "./fixtures";

const items = [
  { ...listing, id: "a", locality: "Trilokpuri" },
  { ...listing, id: "b", locality: "Mundka" },
  { ...listing, id: "c", locality: "trilokpuri" },
];

describe("neighbourhood filter", () => {
  it("keeps only listings written in the chosen area", () => {
    const out = filterListings(items, filterSchema.parse({ area: "Trilokpuri" }));
    expect(out.map((item) => item.id)).toEqual(["a", "c"]);
  });

  it("ignores case and surrounding spaces", () => {
    const out = filterListings(items, filterSchema.parse({ area: "  mundka " }));
    expect(out.map((item) => item.id)).toEqual(["b"]);
  });

  it("keeps everything when no area is chosen", () => {
    expect(filterListings(items, filterSchema.parse({}))).toHaveLength(3);
  });

  it("combines with the search term", () => {
    expect(
      filterListings(items, filterSchema.parse({ area: "Mundka", q: "zzz" })),
    ).toHaveLength(0);
  });
});
