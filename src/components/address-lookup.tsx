import type { Listing } from "@/lib/domain";
import { addressSearchUrl, writtenWhere } from "@/lib/public-location";
import { translator, type Locale } from "@/lib/messages";

export function AddressLookup({ item, locale = "en" }: { item: Listing; locale?: Locale }) {
  const t = translator(locale);
  const searchUrl = addressSearchUrl(item);
  const where = writtenWhere(item);
  return <section id="track" className="stack-sm" aria-label={t("Find the written address")}>
    <h3>{t("Find the written address")}</h3>
    <p className="whitespace-pre-line">{where}</p>
    {searchUrl ? <>
      <a className="btn" href={searchUrl} target="_blank" rel="noopener noreferrer">{t("Search address on Google Maps ↗")}</a>
      <p className="muted">{t("This opens an address search, not a verified serving-point pin. Confirm the venue before travelling.")}</p>
    </> : <p role="status">{t("The available address is too broad for a reliable map search. Use the locality above and confirm the location with the host before travelling.")}</p>}
  </section>;
}
