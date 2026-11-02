import type { Listing } from "./domain";

type WrittenLocation = Pick<
  Listing,
  "venue" | "address" | "locality" | "city" | "state" | "postal_code"
>;

function normalizeText(value: string | null | undefined) {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function postalLine(item: WrittenLocation) {
  const city = (item.city ?? "").trim();
  const state = (item.state ?? "").trim();
  const pin = (item.postal_code ?? "").trim();
  const place =
    state && normalizeText(state) !== normalizeText(city)
      ? `${city}, ${state}`
      : city;
  return [place, pin].filter(Boolean).join(" ");
}

/**
 * Written location parts with the repeated venue/address removed. Imported
 * listings often carry the venue name again in the address and locality, and
 * cards render the title above this text, so a naive join shows the same place
 * three times. Pass `title` on listings that print one above the location.
 */
export function locationParts(
  item: WrittenLocation & { title?: string },
): string[] {
  const title = normalizeText(item.title);
  const address = normalizeText(item.address);
  const venue = (item.venue ?? "").trim();
  const locality = (item.locality ?? "").trim();
  const parts: string[] = [];
  const alreadyStated = (key: string) =>
    Boolean(key) && parts.some((part) => normalizeText(part).includes(key));
  const push = (value: string) => {
    const key = normalizeText(value);
    if (!key || alreadyStated(key)) return;
    parts.push(value.trim());
  };
  if (venue && !title.includes(normalizeText(venue))) push(venue);
  if (address && !title.includes(address)) push(item.address);
  if (locality && !title.includes(normalizeText(locality))) push(locality);
  const postal = postalLine(item);
  if (postal && !title.includes(normalizeText(postal))) push(postal);
  return parts;
}

/**
 * Multi-line written address for detail pages. The street address is always
 * kept — it is the actionable part — while the venue is dropped when the page
 * heading above already states it.
 */
export function writtenWhere(item: WrittenLocation & { title?: string }) {
  const title = normalizeText(item.title);
  const venue = (item.venue ?? "").trim();
  const locality = (item.locality ?? "").trim();
  const lines: string[] = [];
  const add = (value: string) => {
    const key = normalizeText(value);
    if (key && !lines.some((line) => normalizeText(line).includes(key)))
      lines.push(value.trim());
  };
  if (venue && !title.includes(normalizeText(venue))) add(venue);
  add(item.address);
  if (locality && !title.includes(normalizeText(locality))) add(locality);
  const postal = postalLine(item);
  if (postal && !title.includes(normalizeText(postal))) add(postal);
  return lines.join("\n");
}

export function hasSpecificWrittenAddress(item: WrittenLocation) {
  const address = item.address.trim();
  const locality = item.locality.trim();
  if (!item.city.trim() || address.length < 15 || address.toLowerCase() === locality.toLowerCase()) return false;
  // A locality or district by itself is not a destination. These are written
  // landmarks/address cues, not evidence that a stored map coordinate is exact.
  return (/\b(?:near|opposite|adjacent|behind|between|under)\b/i.test(address) && address.length >= 25)
    || /\b(?:gurdwara|mandir|temple|hospital|institute|community hall)\b/i.test(address)
    || /\b(?:plot|house|shop|building)\s*(?:no\.?\s*)?[a-z]?[- ]?\d+\b/i.test(address)
    || /\b\d{1,3}\/\d{1,3}\b/.test(address);
}

export function addressSearchUrl(item: WrittenLocation): string | null {
  if (!hasSpecificWrittenAddress(item)) return null;
  // Some imported locality tags are broader administrative areas than the
  // written street address. Do not add a conflicting locality to the query.
  const locality = item.address.toLowerCase().includes(item.locality.trim().toLowerCase())
    ? item.locality : "";
  const parts = [item.venue, item.address, locality, item.city, item.state]
    .map((part) => part.trim())
    .filter((part, index, all) => part && all.findIndex((value) => value.toLowerCase() === part.toLowerCase()) === index);
  const params = new URLSearchParams({ api: "1", query: parts.join(", ") });
  return `https://www.google.com/maps/search/?${params}`;
}
