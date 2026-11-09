import Link from "next/link";
import { filterSchema } from "@/lib/domain";
import { getAreas, getListings } from "@/lib/server/data";
import { FilterForm, LoadMore, filterURL, servingNowExplanation } from "@/components/finder";
import { DiscoveryResults } from "@/components/discovery-results";
import { TemporalRefresh } from "@/components/temporal-refresh";
import { PageTitle, Unavailable } from "@/components/shell";
import { AreaMap } from "@/components/area-map";
import { mealAreas } from "@/lib/meal-areas";
import { visibleFrom } from "@/lib/pagination";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export async function generateMetadata() {
  const t = translator(await getLocale());
  return { title: t("Browse meal addresses") };
}
export default async function MapPage({ searchParams }: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = filterSchema.safeParse(Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== "")));
  const filters = parsed.success ? parsed.data : filterSchema.parse({});
  const result = await getListings(filters);
  const total = result.items.length;
  const shown = Math.min(total, visibleFrom(raw.show));
  const locale = await getLocale();
  const t = translator(locale);
  return <div className="section stack address-directory">
    {(filters.when === "now" || filters.when === "soon") && <TemporalRefresh />}
    <PageTitle eyebrow={t("DELHI / MEAL ADDRESSES")} title={t("FIND THE ADDRESS.")}>
      <p>{filters.area
        ? t("Every approved meal written in {area}. Clear the area filter to browse all of Delhi.", { area: filters.area })
        : t("Browse approved free and low-cost meals by their written venue and address. Exact map pins are unavailable until locations are verified.")}</p>
    </PageTitle>
    <FilterForm filters={filters} areas={await getAreas()} locale={locale} action="/map" />
    <div className="row"><Link href={filterURL(filters)} className="btn outline">List view →</Link></div>
    <p id="serving-now-explanation" className="muted text-sm">{servingNowExplanation}</p>
    {result.unavailable ? <Unavailable /> : result.items.length ? <>
      <p className="notice info">Each marker is a <strong>neighbourhood</strong>, not a venue pin. It shows how many meals serve an area — check the written address on each listing before travelling.</p>
      <AreaMap areas={mealAreas(result.items)} active={filters.q} locale={locale} />
      <DiscoveryResults items={result.items.slice(0, shown)} checkedAt={result.checkedAt} locale={locale} />
      <LoadMore filters={filters} shown={shown} total={total} path="/map" locale={locale} />
    </> : <div className="empty stack-sm">
      <p>No meals match these filters.</p>
      <Link href="/map" className="text-link">Clear filters →</Link>
    </div>}
  </div>;
}
