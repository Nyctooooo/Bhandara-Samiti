import Link from "next/link";
import {
  formatDate, formatServingWindows, formatTime, servingStatus, type Listing,
} from "@/lib/domain";
import { publicListingPrice } from "@/lib/public-description";
import { locationParts } from "@/lib/public-location";
import { translate, type Locale } from "@/lib/messages";

export function Status({ item, now, locale = "en" }: { item: Listing; now?: Date; locale?: Locale }) {
  const status = servingStatus(item, now);
  const current = status === "Scheduled now" || status === "Confirmed now";
  return <span className={`status ${current ? "live" : status === "Starting soon" ? "soon" : status === "Ended" ? "ended" : ""} ${status === "Confirmed now" ? "confirmed" : ""}`}>
    {current ? "● " : ""}{translate(locale, status)}
  </span>;
}

export function ListingCard({ item, now, locale = "en" }: { item: Listing; now?: Date; locale?: Locale }) {
  const t = (text: string) => translate(locale, text);
  const place = locationParts(item).join(" · ");
  return <article className="card">
    <Status item={item} now={now} locale={locale} />
    <h3>
      <Link href={`/bhandaras/${item.slug}`}>{item.title}</Link>
    </h3>
    {place && <p className="muted">{place}</p>}
    <p className="mono">{t("PRICE /")} {publicListingPrice(item.description)}</p>
    <strong>
      {item.recurring ? t("Regular service") : formatDate(item.starts_at)} /{" "}
      {item.recurring ? formatServingWindows(item) : `${formatTime(item.starts_at)}–${formatTime(item.ends_at)}`}
    </strong>
    <p>{t("Check access details before visiting")}</p>
    <p className="confirmation">
      {item.confirmed_at
        ? `${t("LAST CONFIRMED")} ${formatDate(item.confirmed_at)} · ${formatTime(item.confirmed_at)}`
        : item.recurring && (!item.serving_start_time || !item.serving_end_time || item.weekdays.length === 0)
          ? t("SCHEDULE DETAILS UNVERIFIED · LIVE SERVING NOT CONFIRMED")
          : t("SCHEDULE LISTED · LIVE SERVING NOT CONFIRMED")}
    </p>
    <Link href={`/bhandaras/${item.slug}#track`} className="btn full">{t("View address & details →")}</Link>
  </article>;
}
