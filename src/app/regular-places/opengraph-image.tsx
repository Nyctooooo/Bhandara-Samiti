import { OG_CONTENT_TYPE, OG_SIZE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Regular community meals that open every day in Delhi";

export default function Image() {
  return renderCard({
    badge: "EVERY DAY",
    title: "SOME TABLES OPEN EVERY DAY.",
    lines: [
      "Daily langar, temple meals and neighbourhood canteens.",
      "A regular schedule is a plan — check the latest confirmation.",
    ],
  });
}
