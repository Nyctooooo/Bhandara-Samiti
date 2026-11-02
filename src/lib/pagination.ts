import type { Filters } from "./domain";

const FILTER_KEYS = ["q", "area", "campus", "when", "category", "regular", "date"] as const;

/** Cards shown before the reader asks for more. */
export const INITIAL_VISIBLE = 6;
/** Cards added by each "load more" step. */
export const VISIBLE_STEP = 12;

export function visibleFrom(raw: string | string[] | undefined) {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  if (!raw || !Number.isFinite(value)) return INITIAL_VISIBLE;
  return Math.min(Math.max(Math.round(value), INITIAL_VISIBLE), 500);
}

/** Same filters, a longer list. Filters stay in the URL so the page is shareable. */
export function listHref(
  filters: Filters,
  visible: number,
  pathname = "/bhandaras",
) {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value !== undefined && value !== "" && value !== "all")
      params.set(key, String(value));
  }
  if (visible > INITIAL_VISIBLE) params.set("show", String(visible));
  return `${pathname}${params.size ? `?${params}` : ""}`;
}
