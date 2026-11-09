import { OG_CONTENT_TYPE, OG_SIZE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Find free and low-cost community meals in Delhi";

export default function Image() {
  return renderCard({
    badge: "FIND FOOD",
    title: "FIND FOOD IN DELHI.",
    lines: [
      "Bhandara, langar, temple meals and low-cost canteens.",
      "Filter by area, day and serving time.",
    ],
  });
}
