import { OG_CONTENT_TYPE, OG_SIZE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Meal addresses across Delhi neighbourhoods on one map";

export default function Image() {
  return renderCard({
    badge: "MAP",
    title: "FIND THE ADDRESS.",
    lines: [
      "Every Delhi neighbourhood with a listed meal, on one map.",
      "No coordinates guessing — written addresses only.",
    ],
  });
}
