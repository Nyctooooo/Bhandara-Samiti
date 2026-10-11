import Image from "next/image";
import Link from "next/link";
import {
  campuses,
  type Filters,
} from "@/lib/domain";
import { getListings } from "@/lib/server/data";
import { DiscoveryResults } from "./discovery-results";
import { TemporalRefresh } from "./temporal-refresh";
import { UseLocationButton } from "./visitor-location";
export const servingNowExplanation = "Serving now includes meals scheduled for this IST time. Confirmed now means a recent on-site confirmation; Scheduled now is not live verification.";
export function FilterForm({ filters, action = "/bhandaras" }: { filters: Filters; action?: string }) {
  return (
    <form action={action} className="filters" role="search">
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
          aria-describedby="serving-now-explanation"
        >
          {[
            ["all", "All meals"],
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
      <button className="btn">Find food →</button>
    </form>
  );
}
export function filterURL(
  f: Filters,
  overrides: Record<string, string | number> = {},
  pathname = "/bhandaras",
) {
  const params = new URLSearchParams();
  const values = { ...f, ...overrides };
  for (const key of ["q", "campus", "when", "category", "regular", "date"] as const) {
    const value = values[key];
    if (value !== undefined && value !== "" && value !== "all") params.set(key, String(value));
  }
  return `${pathname}${params.size ? `?${params}` : ""}`;
}
export async function Finder({
  filters,
  compact = false,
}: {
  filters: Filters;
  compact?: boolean;
}) {
  const result = await getListings(filters);
  const namedCampus = Boolean(filters.campus && filters.campus !== "other");
  return (
    <section id="find-food" className="section stack" tabIndex={-1}>
      {(filters.when === "now" || filters.when === "soon") && <TemporalRefresh />}
      <hr className="rule" />
      <div className="finder-top">
        <h2>
          WHAT’S
          <br />
          SERVING?
        </h2>
        <div className="stack-sm">
          <span className="eyebrow">DISCOVER / DELHI</span>
          <strong>
            {namedCampus && filters.campus ? `Nearest to ${campuses[filters.campus]}` :
              filters.campus === "other" ? "Other area listings" : "All Delhi"}
          </strong>
          <p className="muted">
            {namedCampus
              ? "Sorted from the selected campus to listed map pins. Your GPS does not change this order."
              : filters.campus === "other"
                ? "Showing listings tagged Other area. Share your location to sort these nearest first."
                : "Find free and low-cost community meals across Delhi. Share your location to sort nearest first."}
          </p>
          {!compact && !namedCampus && <UseLocationButton />}
        </div>
      </div>
      <FilterForm filters={filters} />
      <div className="filter-tabs">
        {[
          ["now", "Serving now"],
          ["soon", "Starting soon"],
          ["all", "All meals"],
        ].map(([id, label]) => (
          <Link
            className={`btn ${filters.when === id ? "lime" : "outline"}`}
            href={filterURL(filters, { when: id })}
            key={id}
            aria-current={filters.when === id ? "page" : undefined}
            aria-describedby={id === "now" ? "serving-now-explanation" : undefined}
          >
            {label}
          </Link>
        ))}
        <Link
          className="btn outline"
          href={filterURL(filters, {}, "/map")}
        >
          Map view →
        </Link>
      </div>
      <p id="serving-now-explanation" className="muted text-sm">
        {servingNowExplanation}
      </p>
      {result.items.length ? <DiscoveryResults items={result.items} checkedAt={result.checkedAt} compact={compact} campus={filters.campus} /> : (
        <div id="meal-results" className="empty" role="region" aria-label="Meal results" tabIndex={-1}>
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
                : "No meals match these filters. Try All Delhi or another time."}
            </p>
            <Link
              href="/bhandaras"
              className="text-link"
            >
              {result.unavailable ? "Try again →" : "Clear filters →"}
            </Link>
          </div>
        </div>
      )}
      {compact && result.items.length > 3 && (
        <Link className="btn outline" href="/bhandaras">
          See all Delhi meals →
        </Link>
      )}
      <p className="muted text-sm">
        Distances use listed map pins, which may not mark an entrance. Check the details before travelling.
      </p>
    </section>
  );
}
