import { areaPoints } from "./area-points";
import type { Listing } from "./domain";

export type MealArea = {
  locality: string;
  latitude: number;
  longitude: number;
  count: number;
};

/**
 * Groups approved listings by the neighbourhood they are written in. A locality
 * centre is a neighbourhood, not a venue position: the public map may use this
 * to say "three meals serve this area", never to point at a serving door.
 * Listings whose locality has no known centre are left off the map and remain
 * available in the list beneath it.
 */
export function mealAreas(
  items: Listing[],
  points: Record<string, { latitude: number; longitude: number }> = areaPoints,
): MealArea[] {
  const index = new Map(
    Object.entries(points).map(([name, point]) => [
      name.toLowerCase(),
      { name, ...point },
    ]),
  );
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = (item.locality ?? "").trim().toLowerCase();
    if (!key || !index.has(key)) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([key, count]) => {
      const area = index.get(key)!;
      return {
        locality: area.name,
        latitude: area.latitude,
        longitude: area.longitude,
        count,
      };
    })
    .sort((a, b) => b.count - a.count || a.locality.localeCompare(b.locality));
}
