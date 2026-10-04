import { hasValidCoordinates } from "./domain";

type Point = { x: number; y: number };
type Located = { id: string; latitude: number | null; longitude: number | null };

export type MapCluster<T extends Located> = {
  latitude: number;
  longitude: number;
  items: T[];
};

// Keep the marker at a real stored coordinate. Group exact matches first, then
// nearby positions in screen pixels so panning/zooming never invents a map pin.
export function clusterMapLocations<T extends Located>(
  items: T[],
  project: (longitude: number, latitude: number) => Point,
  radius = 48,
): MapCluster<T>[] {
  const exact = new Map<string, MapCluster<T>>();
  for (const item of items) {
    if (!hasValidCoordinates(item)) continue;
    const key = `${item.latitude},${item.longitude}`;
    const group = exact.get(key);
    if (group) group.items.push(item);
    else exact.set(key, { latitude: item.latitude!, longitude: item.longitude!, items: [item] });
  }
  const positions = [...exact.values()].sort((a, b) =>
    a.latitude - b.latitude || a.longitude - b.longitude);
  const clusters: Array<MapCluster<T> & { screen: Point }> = [];
  for (const position of positions) {
    const screen = project(position.longitude, position.latitude);
    const nearest = clusters.find((cluster) =>
      Math.hypot(screen.x - cluster.screen.x, screen.y - cluster.screen.y) <= radius);
    if (nearest) nearest.items.push(...position.items);
    else clusters.push({ ...position, screen, items: [...position.items] });
  }
  return clusters.map(({ latitude, longitude, items }) => ({
    latitude, longitude, items: items.sort((a, b) => a.id.localeCompare(b.id)),
  }));
}
