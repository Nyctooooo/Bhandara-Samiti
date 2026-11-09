import { OG_CONTENT_TYPE, OG_SIZE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Upcoming one-off bhandaras in Delhi";

export default function Image() {
  return renderCard({
    badge: "UPCOMING",
    title: "UPCOMING BHANDARAS.",
    lines: [
      "One-off meals and festival bhandaras, soonest first.",
      "Dates, times and the written address for each.",
    ],
  });
}
