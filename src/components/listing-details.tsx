import { formatDate, formatServingWindows, formatTime, type Listing } from "@/lib/domain";
import { LiveStatus } from "./live-status";
import { publicListingPrice } from "@/lib/public-description";
export { publicListingDescription } from "@/lib/public-description";
export function ListingDetails({ item, description = item.description }: { item: Listing; description?: string }) {
  const where = `${item.venue}\n${item.address}\n${item.locality}, ${item.city}, ${item.state}${item.postal_code ? ` ${item.postal_code}` : ""}`;
  const when = item.recurring
    ? [
        "Regular service",
        `${formatServingWindows(item)}${item.serving_start_time && item.serving_end_time ? " IST" : ""}`,
        item.weekdays.length
          ? item.weekdays.map((i) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i]).join(", ")
          : "Recurring schedule — exact days not verified",
        item.recurrence_starts_on ? `From ${formatDate(`${item.recurrence_starts_on}T00:00:00+05:30`)}` : "",
        item.recurrence_ends_on ? `Until ${formatDate(`${item.recurrence_ends_on}T00:00:00+05:30`)}` : "",
      ].filter(Boolean).join("\n")
    : `${formatDate(item.starts_at)} · ${formatTime(item.starts_at)}–${formatTime(item.ends_at)} IST`;
  return (
    <div className="stack">
      <LiveStatus item={item} />
      <h2>{item.title}</h2>
      <p className="whitespace-pre-line break-words">{description}</p>
      <hr className="rule" />
      <dl className="detail-info">
        {[
          ["Price", publicListingPrice(description)],
          ["Where", where],
          ["When", when],
          ["What to expect", item.food],
          ["Access", item.access_info],
          ["Organizer", item.organizer],
          [
            "Latest confirmation",
            item.confirmed_at
              ? `${formatDate(item.confirmed_at)} · ${formatTime(item.confirmed_at)} IST`
              : "No recent serving confirmation.",
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="muted">
        Please respect the host, avoid food waste and follow the serving queue.
      </p>
    </div>
  );
}
