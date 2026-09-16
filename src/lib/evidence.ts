import { z } from "zod";
export const captureSchema = z.strictObject({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  accuracy: z.number().finite().min(0).max(100000),
  timestamp: z.iso.datetime(),
});
export type Capture = z.infer<typeof captureSchema>;
export function locationSignal(distance: number | null, accuracy: number | null) {
  if (distance === null || accuracy === null) return "No capture location supplied";
  if (accuracy > 100) return "Low accuracy — check the destination manually";
  if (distance <= 250) return "On-site / close";
  if (distance <= 5000) return "Nearby";
  return "Far from claimed location — ask for context";
}
export function directionsUrl(latitude: number, longitude: number) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude)>90 || Math.abs(longitude)>180) throw new Error("Invalid destination");
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${latitude},${longitude}`)}`;
}
