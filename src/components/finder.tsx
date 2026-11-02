import Image from "next/image";
import Link from "next/link";
import {
  type Filters,
} from "@/lib/domain";
import { getAreas, getListings } from "@/lib/server/data";
import { INITIAL_VISIBLE, VISIBLE_STEP, listHref } from "@/lib/pagination";
import { DiscoveryResults } from "./discovery-results";
import { TemporalRefresh } from "./temporal-refresh";
export const servingNowExplanation = "Serving now includes meals scheduled for this IST time. Confirmed now means a recent on-site confirmation; Scheduled now is not live verification.";
export function FilterForm({ filters, areas, action = "/bhandaras" }: { filters: Filters; areas: string[]; action?: string }) {
  return (
    <>
      <form action={action} className="filters" role="search">
        {filters.regular && <input type="hidden" name="regular" value="true" />}
        {filters.campus && <input type="hidden" name="campus" value={filters.campus} />}
        <div className="field search-field">
          <label htmlFor="q">Search</label>
          <input
            id="q"
            name="q"
            defaultValue={filters.q}
            placeholder="Venue, locality or city"
            maxLength={100}
          />
        </div>
        <div className="field">
          <label htmlFor="area">Area / neighbourhood</label>
          <select
            id="area"
            name="area"
            defaultValue={filters.area ?? ""}
            aria-describedby="area-explanation"
          >
            <option value="">All Delhi</option>
            {areas.map((name) => (
              <option key={name} value={name}>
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
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" name="category" defaultValue={filters.category ?? ""}>
            <option value="">All meals</option>
            <option value="bhandara">Bhandara</option>
            <option value="langar">Langar</option>
            <option value="community-meal">Community meal</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" name="date" defaultValue={filters.date} />
        </div>
        <button className="btn">Find food →</button>
      </form>
      {/* Kept outside the grid so the hint cannot change row alignment. */}
      <p id="area-explanation" className="muted text-sm">
        Shows only meals whose written address is in this area. Clear it to see
        all of Delhi.
      </p>
    </>
  );
}
export function filterURL(
  f: Filters,
  overrides: Record<string, string | number> = {},
  pathname = "/bhandaras",
) {
  const params = new URLSearchParams();
  const values = { ...f, ...overrides };
  for (const key of ["q", "area", "campus", "when", "category", "regular", "date"] as const) {
    const value = values[key];
    if (value !== undefined && value !== "" && value !== "all") params.set(key, String(value));
  }
  return `${pathname}${params.size ? `?${params}` : ""}`;
}
export function LoadMore({
  filters,
  shown,
  total,
  path = "/bhandaras",
}: {
  filters: Filters;
  shown: number;
  total: number;
  path?: string;
}) {
  if (total <= shown)
    return (
      <div className="load-more">
        <p className="muted text-sm">
          Showing all {total} meal{total === 1 ? "" : "s"}.
        </p>
      </div>
    );
  const step = Math.min(VISIBLE_STEP, total - shown);
  return (
    <div className="load-more stack-sm">
      <p className="muted text-sm">
        Showing {shown} of {total} meals.
      </p>
      <div className="row">
        <Link className="btn" href={listHref(filters, shown + step, path)}>
          Load {step} more →
        </Link>
        <Link className="btn outline" href={listHref(filters, total, path)}>
          Show all {total} →
        </Link>
      </div>
    </div>
  );
}
export async function Finder({
  filters,
  areas,
  compact = false,
  visible = INITIAL_VISIBLE,
  path = "/bhandaras",
}: {
  filters: Filters;
  /** Defaults to the distinct localities in the catalogue. */
  areas?: string[];
  compact?: boolean;
  visible?: number;
  path?: string;
}) {
  const result = await getListings(filters);
  const areaOptions = areas ?? (await getAreas());
  const total = result.items.length;
  const shown = compact ? Math.min(total, 3) : Math.min(total, visible);
  const items = result.items.slice(0, shown);
  const namedArea = Boolean(filters.area);
  return (
    <section id="find-food" className="section stack finder-section" tabIndex={-1}>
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
          <strong>{namedArea ? filters.area : "All Delhi"}</strong>
          <p className="muted">
            {namedArea
              ? `Every approved meal written in ${filters.area}. Clear the area filter to see all of Delhi.`
              : "Find free and low-cost community meals across Delhi by venue or locality. Check the written address before visiting."}
          </p>
        </div>
      </div>
      <FilterForm filters={filters} areas={areaOptions} />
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
          Browse addresses →
        </Link>
      </div>
      <p id="serving-now-explanation" className="muted text-sm">
        {servingNowExplanation}
      </p>
      {result.items.length ? <DiscoveryResults items={items} checkedAt={result.checkedAt} /> : (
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
                ? "Meal listings are temporarily unavailable. Please check back shortly."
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
      {!compact && total > 0 && (
        <LoadMore filters={filters} shown={shown} total={total} path={path} />
      )}
      <p className="muted text-sm">Addresses and serving times are listed information, not on-site verification. Confirm details before travelling.</p>
    </section>
  );
}
