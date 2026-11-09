import { getListing } from "@/lib/server/data";
import { OG_CONTENT_TYPE, OG_SIZE, renderCard } from "@/lib/og";
import { formatDate, formatTime, type Listing } from "@/lib/domain";
import { publicListingPrice } from "@/lib/public-description";
import { locationParts } from "@/lib/public-location";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "A community meal listed on Bhandara Samiti";

function when(item: Listing) {
  if (item.recurring) {
    const start = item.serving_start_time?.slice(0, 5);
    const end = item.serving_end_time?.slice(0, 5);
    return start && end ? `${start}–${end} IST` : "Recurring meal";
  }
  if (!item.starts_at) return "Date to be confirmed";
  const day = formatDate(item.starts_at);
  return item.ends_at
    ? `${day} · ${formatTime(item.starts_at)}–${formatTime(item.ends_at)}`
    : day;
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { item } = await getListing(slug);
  const where = item ? locationParts(item).join(", ") : "Delhi";
  return renderCard({
    badge: item ? publicListingPrice(item.description) : "BHANDARA SAMITI",
    title: item?.title ?? "FREE & LOW-COST COMMUNITY MEALS.",
    lines: item ? [where, when(item)] : ["Find a meal, check the address, go."],
  });
}
