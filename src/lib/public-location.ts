import type { Listing } from "./domain";

type WrittenLocation = Pick<Listing, "venue" | "address" | "locality" | "city" | "state">;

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
