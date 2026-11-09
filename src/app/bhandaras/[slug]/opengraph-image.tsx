import { ImageResponse } from "next/og";
import { getListing } from "@/lib/server/data";
import { formatDate, formatTime, type Listing } from "@/lib/domain";
import { publicListingPrice } from "@/lib/public-description";
import { locationParts } from "@/lib/public-location";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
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
  const title = item?.title ?? "Bhandara Samiti";
  const where = item ? locationParts(item).join(", ") : "Delhi";
  const price = item ? publicListingPrice(item.description) : "Free and low-cost meals";
  const date = item ? when(item) : "";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f2ece1",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -2, color: "#14110d" }}>
              BHANDARA.
            </div>
            <div style={{ fontSize: 20, letterSpacing: 6, color: "#6b6357" }}>
              SAMITI / DELHI
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "#1b32e0",
              color: "#f8f4ec",
              padding: "12px 22px",
              fontSize: 22,
              letterSpacing: 2,
            }}
          >
            {price}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: title.length > 42 ? 58 : 76,
              fontWeight: 800,
              lineHeight: 1.02,
              color: "#14110d",
              maxWidth: 980,
            }}
          >
            {title.slice(0, 90)}
          </div>
          <div style={{ display: "flex", gap: 28, fontSize: 30, color: "#3d372e" }}>
            <span>{where}</span>
            {date ? <span>·</span> : null}
            {date ? <span>{date}</span> : null}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "3px solid #14110d",
            paddingTop: 22,
            fontSize: 24,
            letterSpacing: 2,
            color: "#3d372e",
          }}
        >
          <span>FREE &amp; LOW-COST COMMUNITY MEALS</span>
          <span>bhandara-samiti.vercel.app</span>
        </div>
      </div>
    ),
    size,
  );
}
