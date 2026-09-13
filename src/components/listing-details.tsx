import { formatDate, formatTime, type Listing } from "@/lib/domain";
import { Status } from "./finder";
export function ListingDetails({ item }: { item: Listing }) {
  return (
    <div className="stack">
      <Status item={item} />
      <h2>{item.title}</h2>
      <p className="whitespace-pre-line break-words">{item.description}</p>
      <hr className="rule" />
      <dl className="detail-info">
        {[
          [
            "Where",
            `${item.venue}\n${item.address}\n${item.locality}, ${item.city}, ${item.state} ${item.postal_code}`,
          ],
          [
            "When",
            `${item.recurring ? "Regular service" : formatDate(item.starts_at)} · ${formatTime(item.starts_at)}–${formatTime(item.ends_at)} IST${item.recurring ? "\n" + item.weekdays.map((i) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i]).join(", ") : ""}`,
          ],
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
