import { describe, expect, it } from "vitest";
import { clusterMapLocations } from "../src/lib/map-clusters";

const item = (id: string, latitude: number | null, longitude: number | null) => ({ id, latitude, longitude });
const project = (longitude: number, latitude: number) => ({ x: longitude * 100, y: latitude * 100 });

describe("map presentation groups", () => {
  it("keeps every exact-coordinate listing selectable in one counted group", () => {
    const records = Array.from({ length: 21 }, (_, index) => item(String(index), 28.55, 77.16));
    const groups = clusterMapLocations(records, project);
    expect(groups).toHaveLength(1);
    expect(groups[0].items.map((record) => record.id)).toHaveLength(21);
    expect(groups[0]).toMatchObject({ latitude: 28.55, longitude: 77.16 });
  });

  it("groups nearby positions at ordinary zoom but separates them when projected farther apart", () => {
    const records = [item("a", 28.55, 77.16), item("b", 28.56, 77.17)];
    expect(clusterMapLocations(records, project)).toHaveLength(1);
    const zoomed = clusterMapLocations(records, (longitude, latitude) =>
      ({ x: longitude * 10000, y: latitude * 10000 }));
    expect(zoomed).toHaveLength(2);
    expect(zoomed.flatMap((group) => group.items)).toHaveLength(2);
  });

  it("retains a single coordinate, excludes missing pins, and preserves source coordinates", () => {
    const groups = clusterMapLocations([item("single", 28.61, 77.2), item("missing", null, null)], project);
    expect(groups).toEqual([{ latitude: 28.61, longitude: 77.2,
      items: [{ id: "single", latitude: 28.61, longitude: 77.2 }] }]);
  });

  it("only groups the eligible rows supplied to it", () => {
    const eligible = [item("first", 28.61, 77.2), item("second", 28.61, 77.2)];
    expect(clusterMapLocations(eligible, project).flatMap((group) => group.items.map((record) => record.id)))
      .toEqual(["first", "second"]);
  });
});
