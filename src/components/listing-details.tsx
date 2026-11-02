import { formatDate, formatServingWindows, formatTime, type Listing } from "@/lib/domain";
import { LiveStatus } from "./live-status";
import { publicListingPrice } from "@/lib/public-description";
import { writtenWhere } from "@/lib/public-location";
import { translator, type Locale } from "@/lib/messages";
export { publicListingDescription } from "@/lib/public-description";
export function ListingDetails({
  item,
  description = item.description,
  sourceNote,
  locale = "en",
}: {
  item: Listing;
  description?: string;
  sourceNote?: string;
  locale?: Locale;
}) {
  const t = translator(locale);
  const where = writtenWhere(item);
  const when = item.recurring
    ? [
        t("Regular service"),
        `${formatServingWindows(item)}${item.serving_start_time && item.serving_end_time ? " IST" : ""}`,
        item.weekdays.length
          ? item.weekdays.map((i) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i]).join(", ")
          : t("Recurring schedule — exact days not verified"),
        item.recurrence_starts_on ? `From ${formatDate(`${item.recurrence_starts_on}T00:00:00+05:30`)}` : "",
        item.recurrence_ends_on ? `Until ${formatDate(`${item.recurrence_ends_on}T00:00:00+05:30`)}` : "",
      ].filter(Boolean).join("\n")
    : `${formatDate(item.starts_at)} · ${formatTime(item.starts_at)}–${formatTime(item.ends_at)} IST`;
  // The importer appends dated notes to the organizer field after a semicolon,
  // e.g. "Government of NCT Delhi / DUSIB; April assigned food vendor: ...".
  // Those notes describe the source snapshot, not the current organizer.
  const [organizer, ...organizerNotes] = (item.organizer ?? "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
  const notes = [sourceNote, ...organizerNotes].filter(Boolean).join("\n");
  return (
    <div className="stack">
      <LiveStatus item={item} locale={locale} />
      <h2>{item.title}</h2>
      {description ? (
        <p className="whitespace-pre-line break-words">{description}</p>
      ) : null}
      <hr className="rule" />
      <dl className="detail-info">
        {[
          [t("Price"), publicListingPrice(item.description)],
          [t("Where"), where],
          [t("When"), when],
          [t("What to expect"), item.food],
          [t("Access"), item.access_info],
          [t("Organizer"), organizer],
          [
            t("Latest confirmation"),
            item.confirmed_at
              ? `${formatDate(item.confirmed_at)} · ${formatTime(item.confirmed_at)} IST`
              : t("No recent serving confirmation."),
          ],
        ]
          .filter(([, value]) => Boolean(value))
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      {notes ? (
        <p className="muted text-sm whitespace-pre-line">
          {t("Source note (recorded from the original dataset):")} {notes}
        </p>
      ) : null}
      <p className="muted">
        {t("Please respect the host, avoid food waste and follow the serving queue.")}
      </p>
    </div>
  );
}
