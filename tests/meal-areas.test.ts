import { describe, expect, it } from "vitest";
import { mealAreas } from "../src/lib/meal-areas";
import { listing } from "./fixtures";

const points = {
  "Shalimar Bagh": { latitude: 28.70813, longitude: 77.16119 },
  Mundka: { latitude: 28.68163, longitude: 77.03289 },
};
// The fixture serves 07:00–09:00 UTC on 2030-09-13.
const during = new Date("2030-09-13T07:30:00Z");
const after = new Date("2030-09-13T12:00:00Z");

describe("neighbourhood map areas", () => {
  it("counts listings per locality, busiest first", () => {
    const areas = mealAreas(
      [
        { ...listing, id: "a", locality: "Shalimar Bagh", title: "A" },
        { ...listing, id: "b", locality: "Shalimar Bagh", title: "B" },
        { ...listing, id: "c", locality: "Mundka", title: "C" },
      ],
      points,
      after,
    );
    expect(areas.map((area) => [area.locality, area.count])).toEqual([
      ["Shalimar Bagh", 2],
      ["Mundka", 1],
    ]);
    expect(areas[0]).toMatchObject({
      latitude: 28.70813,
      longitude: 77.16119,
    });
  });

  it("matches locality case-insensitively and ignores surrounding spaces", () => {
    const areas = mealAreas(
      [{ ...listing, locality: "  shalimar bagh " }],
      points,
      after,
    );
    expect(areas).toHaveLength(1);
    expect(areas[0].locality).toBe("Shalimar Bagh");
  });

  it("leaves off localities with no known centre instead of guessing", () => {
    expect(
      mealAreas([{ ...listing, locality: "Nowhere Nagar" }], points, after),
    ).toEqual([]);
    expect(mealAreas([{ ...listing, locality: "" }], points, after)).toEqual([]);
  });

  it("places an area from the locality centre, never the listing point", () => {
    const [area] = mealAreas([{ ...listing, locality: "Mundka" }], points, after);
    expect(area.latitude).not.toBe(listing.latitude);
    expect(area.longitude).not.toBe(listing.longitude);
  });

  it("counts meals serving now and lists them first", () => {
    const ended = {
      ...listing,
      id: "z",
      title: "Finished",
      locality: "Mundka",
      starts_at: "2030-09-13T02:00:00Z",
      ends_at: "2030-09-13T03:00:00Z",
    };
    const serving = { ...listing, id: "y", title: "Serving", locality: "Mundka" };
    const [area] = mealAreas([ended, serving], points, during);
    expect(area.count).toBe(2);
    expect(area.live).toBe(1);
    expect(area.meals.map((meal) => meal.title)).toEqual(["Serving", "Finished"]);
    expect(area.meals[0].status).toBe("Scheduled now");
  });

  it("orders areas by meals serving now, then by total", () => {
    const areas = mealAreas(
      [
        { ...listing, id: "a", locality: "Shalimar Bagh", title: "A" },
        { ...listing, id: "b", locality: "Shalimar Bagh", title: "B" },
        { ...listing, id: "c", locality: "Mundka", title: "C" },
      ],
      points,
      during,
    );
    expect(areas.every((area) => area.live === area.count)).toBe(true);
    expect(areas[0].count).toBe(2);
  });
});
