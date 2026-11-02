import Link from "next/link";
import {
  formatDate, formatServingWindows, formatTime, servingStatus, type Listing,
} from "@/lib/domain";
import { publicListingPrice } from "@/lib/public-description";
import { locationParts } from "@/lib/public-location";

export function Status({ item, now }: { item: Listing; now?: Date }) {
  const status = servingStatus(item, now);
  const current = status === "Scheduled now" || status === "Confirmed now";
  return <span className={`status ${current ? "live" : status === "Starting soon" ? "soon" : status === "Ended" ? "ended" : ""} ${status === "Confirmed now" ? "confirmed" : ""}`}>
    {current ? "● " : ""}{status}
  </span>;
}

export function ListingCard({ item, now }: { item: Listing; now?: Date }) {
  const place = locationParts(item).join(" · ");
  return <article className="card">
    <Status item={item} now={now} />
    <h3>
      <Link href={`/bhandaras/${item.slug}`}>{item.title}</Link>
    </h3>
    {place && <p className="muted">{place}</p>}
    <p className="mono">PRICE / {publicListingPrice(item.description)}</p>
    <strong>
      {item.recurring ? "Regular service" : formatDate(item.starts_at)} /{" "}
      {item.recurring ? formatServingWindows(item) : `${formatTime(item.starts_at)}–${formatTime(item.ends_at)}`}
    </strong>
    <p>Check access details before visiting</p>
    <p className="confirmation">
      {item.confirmed_at
        ? `LAST CONFIRMED ${formatDate(item.confirmed_at)} · ${formatTime(item.confirmed_at)}`
        : item.recurring && (!item.serving_start_time || !item.serving_end_time || item.weekdays.length === 0)
          ? "SCHEDULE DETAILS UNVERIFIED · LIVE SERVING NOT CONFIRMED"
          : "SCHEDULE LISTED · LIVE SERVING NOT CONFIRMED"}
    </p>
    <Link href={`/bhandaras/${item.slug}#track`} className="btn full">View address &amp; details →</Link>
  </article>;
}
