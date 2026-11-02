import { describe, expect, it } from "vitest";
import { mealAreas } from "../src/lib/meal-areas";
import { listing } from "./fixtures";

const points = {
  "Shalimar Bagh": { latitude: 28.70813, longitude: 77.16119 },
  Mundka: { latitude: 28.68163, longitude: 77.03289 },
};

describe("neighbourhood map areas", () => {
  it("counts listings per locality, busiest first", () => {
    const items = [
      { ...listing, id: "a", locality: "Shalimar Bagh" },
      { ...listing, id: "b", locality: "Shalimar Bagh" },
      { ...listing, id: "c", locality: "Mundka" },
    ];
    expect(mealAreas(items, points)).toEqual([
      { locality: "Shalimar Bagh", latitude: 28.70813, longitude: 77.16119, count: 2 },
      { locality: "Mundka", latitude: 28.68163, longitude: 77.03289, count: 1 },
    ]);
  });

  it("matches locality case-insensitively and ignores surrounding spaces", () => {
    const areas = mealAreas(
      [{ ...listing, locality: "  shalimar bagh " }],
      points,
    );
    expect(areas).toHaveLength(1);
    expect(areas[0].locality).toBe("Shalimar Bagh");
  });

  it("leaves off localities with no known centre instead of guessing", () => {
    expect(mealAreas([{ ...listing, locality: "Nowhere Nagar" }], points)).toEqual(
      [],
    );
    expect(mealAreas([{ ...listing, locality: "" }], points)).toEqual([]);
  });

  it("places an area from the locality centre, never the listing point", () => {
    const [area] = mealAreas([{ ...listing, locality: "Mundka" }], points);
    expect(area.latitude).not.toBe(listing.latitude);
    expect(area.longitude).not.toBe(listing.longitude);
  });
});
