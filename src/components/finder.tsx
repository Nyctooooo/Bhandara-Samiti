import Image from "next/image";
import Link from "next/link";
import {
  campuses,
  type Filters,
  type Listing,
  servingStatus,
  formatDate,
  formatTime,
  formatServingWindows,
  distanceKm,
} from "@/lib/domain";
import { getListings } from "@/lib/server/data";
export function Status({ item }: { item: Listing }) {
  const s = servingStatus(item);
  return (
    <span
      className={`status ${s === "Serving now" ? "live" : s === "Starting soon" ? "soon" : s === "Ended" ? "ended" : ""}`}
    >
      {s === "Serving now" ? "● " : ""}
      {s}
    </span>
  );
}
export function ListingCard({
  item,
  filters,
}: {
  item: Listing;
  filters?: Filters;
}) {
  return (
    <article className="card">
      <Status item={item} />
      <h3>{item.title}</h3>
      <p className="muted">
        {item.locality}
        {filters?.lat != null && filters.lng != null
          ? ` · ${distanceKm(filters.lat, filters.lng, item.latitude, item.longitude).toFixed(1)} km`
          : ""}
      </p>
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
      <Link href={`/bhandaras/${item.slug}#track`} className="btn full">
        Track Bhandara →
      </Link>
    </article>
  );
}
export function FilterForm({ filters }: { filters: Filters }) {
  return (
    <form action="/bhandaras" className="filters" role="search">
      {filters.regular && <input type="hidden" name="regular" value="true" />}
      <label className="field search-field">
        Search
        <input
          name="q"
          defaultValue={filters.q}
          placeholder="Venue, locality or city"
          maxLength={100}
        />
      </label>
      <div className="field">
        <label htmlFor="campus">Campus / area</label>
        <select
          id="campus"
          name="campus"
          defaultValue={filters.campus ?? ""}
        >
          <option value="">All areas</option>
          {Object.entries(campuses).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="when">When</label>
        <select
          id="when"
          name="when"
          defaultValue={filters.when}
        >
          {[
            ["all", "All nearby"],
            ["now", "Serving now"],
            ["soon", "Starting soon"],
            ["today", "Today"],
            ["upcoming", "Upcoming"],
          ].map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <label className="field">
        Category
        <select name="category" defaultValue={filters.category ?? ""}>
          <option value="">All meals</option>
          <option value="bhandara">Bhandara</option>
          <option value="langar">Langar</option>
          <option value="community-meal">Community meal</option>
        </select>
      </label>
      <label className="field">
        Date
        <input type="date" name="date" defaultValue={filters.date} />
      </label>
      {filters.lat != null && filters.lng != null && (
        <>
          <input type="hidden" name="lat" value={filters.lat} />
          <input type="hidden" name="lng" value={filters.lng} />
          <label className="field">
            Within
            <select name="radius" defaultValue={filters.radius}>
              <option value="3">3 km</option>
              <option value="5">5 km</option>
              <option value="10">10 km</option>
              <option value="25">25 km</option>
            </select>
          </label>
        </>
      )}
      <button className="btn">Find food →</button>
    </form>
  );
}
export function filterURL(
  f: Filters,
  overrides: Record<string, string | number> = {},
) {
  const params = new URLSearchParams();
  Object.entries({ ...f, ...overrides }).forEach(([k, v]) => {
    if (v !== undefined && v !== "") params.set(k, String(v));
  });
  return `/bhandaras?${params}`;
}
export async function Finder({
  filters,
  compact = false,
}: {
  filters: Filters;
  compact?: boolean;
}) {
  const result = await getListings(filters);
  return (
    <section id="find-food" className="section stack">
      <hr className="rule" />
      <div className="finder-top">
        <h2>
          WHAT’S
          <br />
          SERVING?
        </h2>
        <div className="stack-sm">
          <span className="eyebrow">YOUR STARTING POINT</span>
          <strong>
            {filters.campus
              ? campuses[filters.campus]
              : filters.lat
                ? "Your shared location"
                : "Choose a campus / area"}
          </strong>
          <p className="muted">
            Check the latest confirmation before heading out.
          </p>
        </div>
      </div>
      <FilterForm filters={filters} />
      <div className="filter-tabs">
        {[
          ["now", "Serving now"],
          ["soon", "Starting soon"],
          ["all", "All nearby"],
        ].map(([id, label]) => (
          <Link
            className={`btn ${filters.when === id ? "lime" : "outline"}`}
            href={filterURL(filters, { when: id, page: 1 })}
            key={id}
            aria-current={filters.when === id ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
        <Link
          className="btn outline"
          href={filterURL(filters).replace("/bhandaras?", "/map?")}
        >
          Map view →
        </Link>
      </div>
      {result.items.length ? (
        <div className="grid">
          {(compact ? result.items.slice(0, 3) : result.items).map((item) => (
            <ListingCard key={item.id} item={item} filters={filters} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <Image src="/art/campus-pin.png" alt="" width={140} height={140} />
          <div className="stack-sm">
            <h3>
              {result.unavailable
                ? "The table is being set."
                : "No meals match just yet."}
            </h3>
            <p className="muted">
              {result.unavailable
                ? "Nearby listings are temporarily unavailable. Please check back shortly."
                : "Try another area or time. A regular schedule is not a live serving confirmation."}
            </p>
            <Link
              href={result.unavailable ? "/bhandaras" : "/bhandaras?when=all"}
              className="text-link"
            >
              {result.unavailable ? "Try again →" : "Clear filters →"}
            </Link>
          </div>
        </div>
      )}
      {!compact && (filters.page > 1 || result.hasMore) && (
        <nav className="row" aria-label="Results pages">
          {filters.page > 1 && (
            <Link
              className="btn outline"
              href={filterURL(filters, { page: filters.page - 1 })}
            >
              ← Previous
            </Link>
          )}
          <span>Page {filters.page}</span>
          {result.hasMore && (
            <Link
              className="btn outline"
              href={filterURL(filters, { page: filters.page + 1 })}
            >
              Next →
            </Link>
          )}
        </nav>
      )}
      {compact && result.items.length > 3 && (
        <Link className="btn outline" href="/bhandaras">
          See all nearby meals →
        </Link>
      )}
      <p className="muted text-sm">
        Serving now means a confirmation within 30 minutes, during the listed
        session. All times are Indian Standard Time.
      </p>
    </section>
  );
}
