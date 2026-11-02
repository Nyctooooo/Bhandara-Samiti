import { areaPoints } from "./area-points";
import { servingStatus, type Listing } from "./domain";

export type MealAreaMeal = {
  slug: string;
  title: string;
  status: string;
};

export type MealArea = {
  locality: string;
  latitude: number;
  longitude: number;
  count: number;
  live: number;
  meals: MealAreaMeal[];
};

const LIVE = new Set(["Scheduled now", "Confirmed now"]);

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
  now = new Date(),
): MealArea[] {
  const index = new Map(
    Object.entries(points).map(([name, point]) => [
      name.trim().toLowerCase(),
      { name, ...point },
    ]),
  );
  const groups = new Map<string, MealArea>();
  for (const item of items) {
    const key = (item.locality ?? "").trim().toLowerCase();
    const point = key ? index.get(key) : undefined;
    if (!point) continue;
    let area = groups.get(key);
    if (!area) {
      area = {
        locality: point.name,
        latitude: point.latitude,
        longitude: point.longitude,
        count: 0,
        live: 0,
        meals: [],
      };
      groups.set(key, area);
    }
    const status = servingStatus(item, now);
    area.count += 1;
    if (LIVE.has(status)) area.live += 1;
    area.meals.push({ slug: item.slug, title: item.title, status });
  }
  for (const area of groups.values()) {
    area.meals.sort(
      (a, b) =>
        Number(LIVE.has(b.status)) - Number(LIVE.has(a.status)) ||
        a.title.localeCompare(b.title),
    );
  }
  return [...groups.values()].sort(
    (a, b) =>
      b.live - a.live || b.count - a.count || a.locality.localeCompare(b.locality),
  );
}
