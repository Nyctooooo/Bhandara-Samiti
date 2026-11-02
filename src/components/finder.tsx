import Image from "next/image";
import Link from "next/link";
import { type Filters } from "@/lib/domain";
import { getAreas, getListings } from "@/lib/server/data";
import { getLocale } from "@/lib/server/locale";
import { translate, translator, type Locale } from "@/lib/messages";
import { INITIAL_VISIBLE, VISIBLE_STEP, listHref } from "@/lib/pagination";
import { DiscoveryResults } from "./discovery-results";
import { TemporalRefresh } from "./temporal-refresh";
export const servingNowExplanation = "Serving now includes meals scheduled for this IST time. Confirmed now means a recent on-site confirmation; Scheduled now is not live verification.";
export function FilterForm({
  filters,
  areas,
  locale = "en",
  action = "/bhandaras",
}: {
  filters: Filters;
  areas: string[];
  locale?: Locale;
  action?: string;
}) {
  const t = translator(locale);
  return (
    <>
      <form action={action} className="filters" role="search">
        {filters.regular && <input type="hidden" name="regular" value="true" />}
        {filters.campus && <input type="hidden" name="campus" value={filters.campus} />}
        <div className="field search-field">
          <label htmlFor="q">{t("Search")}</label>
          <input
            id="q"
            name="q"
            defaultValue={filters.q}
            placeholder={t("Venue, locality or city")}
            maxLength={100}
          />
        </div>
        <div className="field">
          <label htmlFor="area">{t("Area / neighbourhood")}</label>
          <select
            id="area"
            name="area"
            defaultValue={filters.area ?? ""}
            aria-describedby="area-explanation"
          >
            <option value="">{t("All Delhi")}</option>
            {areas.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="when">{t("When")}</label>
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
                {t(label)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="category">{t("Category")}</label>
          <select id="category" name="category" defaultValue={filters.category ?? ""}>
            <option value="">{t("All meals")}</option>
            <option value="bhandara">Bhandara</option>
            <option value="langar">Langar</option>
            <option value="community-meal">Community meal</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="date">{t("Date")}</label>
          <input id="date" type="date" name="date" defaultValue={filters.date} />
        </div>
        <button className="btn">{t("Find food →")}</button>
      </form>
      {/* Kept outside the grid so the hint cannot change row alignment. */}
      <p id="area-explanation" className="muted text-sm">
        {t("Shows only meals whose written address is in this area. Clear it to see all of Delhi.")}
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
  locale = "en",
}: {
  filters: Filters;
  shown: number;
  total: number;
  path?: string;
  locale?: Locale;
}) {
  if (total <= shown)
    return (
      <div className="load-more">
        <p className="muted text-sm">
          {translate(locale, "Showing all {total} meals.", { total })}
        </p>
      </div>
    );
  const step = Math.min(VISIBLE_STEP, total - shown);
  return (
    <div className="load-more stack-sm">
      <p className="muted text-sm">
        {translate(locale, "Showing {shown} of {total} meals.", { shown, total })}
      </p>
      <div className="row">
        <Link className="btn" href={listHref(filters, shown + step, path)}>
          {translate(locale, "Load {step} more →", { step })}
        </Link>
        <Link className="btn outline" href={listHref(filters, total, path)}>
          {translate(locale, "Show all {total} →", { total })}
        </Link>
      </div>
    </div>
  );
}
export async function Finder({
  filters,
  areas,
  locale,
  compact = false,
  visible = INITIAL_VISIBLE,
  path = "/bhandaras",
}: {
  filters: Filters;
  /** Defaults to the distinct localities in the catalogue. */
  areas?: string[];
  locale?: Locale;
  compact?: boolean;
  visible?: number;
  path?: string;
}) {
  const result = await getListings(filters);
  const areaOptions = areas ?? (await getAreas());
  const resolved = locale ?? (await getLocale());
  const t = translator(resolved);
  const total = result.items.length;
  const shown = compact ? Math.min(total, 3) : Math.min(total, visible);
  const items = result.items.slice(0, shown);
  const namedArea = Boolean(filters.area);
  return (
    <section id="find-food" className="section stack finder-section" tabIndex={-1}>
      {(filters.when === "now" || filters.when === "soon") && <TemporalRefresh />}
      <hr className="rule" />
      <div className="finder-top">
        <h2>{t("WHAT’S SERVING?")}</h2>
        <div className="stack-sm">
          <span className="eyebrow">{t("DISCOVER / DELHI")}</span>
          <strong>{namedArea ? filters.area : t("All Delhi")}</strong>
          <p className="muted">
            {namedArea
              ? t("Every approved meal written in {area}. Clear the area filter to browse all of Delhi.", { area: filters.area! })
              : t("Find free and low-cost community meals across Delhi by venue or locality. Check the written address before visiting.")}
          </p>
        </div>
      </div>
      <FilterForm filters={filters} areas={areaOptions} locale={resolved} />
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
            {t(label)}
          </Link>
        ))}
        <Link
          className="btn outline"
          href={filterURL(filters, {}, "/map")}
        >
          {t("Browse addresses →")}
        </Link>
      </div>
      <p id="serving-now-explanation" className="muted text-sm">
        {t(servingNowExplanation)}
      </p>
      {result.items.length ? <DiscoveryResults items={items} checkedAt={result.checkedAt} locale={resolved} /> : (
        <div id="meal-results" className="empty" role="region" aria-label="Meal results" tabIndex={-1}>
          <Image src="/art/campus-pin.png" alt="" width={140} height={140} />
          <div className="stack-sm">
            <h3>
              {result.unavailable
                ? t("The table is being set.")
                : t("No meals match just yet.")}
            </h3>
            <p className="muted">
              {result.unavailable
                ? t("Meal listings are temporarily unavailable. Please check back shortly.")
                : t("No meals match these filters. Try All Delhi or another time.")}
            </p>
            <Link
              href="/bhandaras"
              className="text-link"
            >
              {result.unavailable ? t("Try again →") : t("Clear filters →")}
            </Link>
          </div>
        </div>
      )}
      {compact && result.items.length > 3 && (
        <Link className="btn outline" href="/bhandaras">
          {t("See all Delhi meals →")}
        </Link>
      )}
      {!compact && total > 0 && (
        <LoadMore filters={filters} shown={shown} total={total} path={path} locale={resolved} />
      )}
      <p className="muted text-sm">
        {t("Addresses and serving times are listed information, not on-site verification. Confirm details before travelling.")}
      </p>
    </section>
  );
}
