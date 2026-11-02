import type { Listing } from "@/lib/domain";
import { addressSearchUrl, writtenWhere } from "@/lib/public-location";

export function AddressLookup({ item }: { item: Listing }) {
  const searchUrl = addressSearchUrl(item);
  const where = writtenWhere(item);
  return <section id="track" className="stack-sm" aria-label="Find the written address">
    <h3>Find the written address</h3>
    <p className="whitespace-pre-line">{where}</p>
    {searchUrl ? <>
      <a className="btn" href={searchUrl} target="_blank" rel="noopener noreferrer">Search address on Google Maps ↗</a>
      <p className="muted">This opens an address search, not a verified serving-point pin. Confirm the venue before travelling.</p>
    </> : <p role="status">The available address is too broad for a reliable map search. Use the locality above and confirm the location with the host before travelling.</p>}
  </section>;
}
