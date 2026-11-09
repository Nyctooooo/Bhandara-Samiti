import { OG_CONTENT_TYPE, OG_SIZE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Bhandara Samiti — free and low-cost community meals in Delhi";

export default function Image() {
  return renderCard({
    badge: "DELHI",
    title: "FREE & LOW-COST COMMUNITY MEALS.",
    lines: [
      "Address-first listings for bhandaras, langar and canteens.",
      "Check the written address, price and time before you go.",
    ],
  });
}
