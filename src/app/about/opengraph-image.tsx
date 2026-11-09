import { OG_CONTENT_TYPE, OG_SIZE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "About Bhandara Samiti, a directory of free and low-cost meals in Delhi";

export default function Image() {
  return renderCard({
    badge: "ABOUT",
    title: "ONE TABLE. MANY PLATES.",
    lines: [
      "A community directory of free and low-cost meals in Delhi.",
      "No account needed to browse or eat.",
    ],
  });
}
