import Link from "next/link";
import { campuses, filterSchema } from "@/lib/domain";
import { getListings } from "@/lib/server/data";
import { FilterForm, LoadMore, filterURL, servingNowExplanation } from "@/components/finder";
import { DiscoveryResults } from "@/components/discovery-results";
import { TemporalRefresh } from "@/components/temporal-refresh";
import { PageTitle, Unavailable } from "@/components/shell";
import { AreaMap } from "@/components/area-map";
import { mealAreas } from "@/lib/meal-areas";
import { visibleFrom } from "@/lib/pagination";
export const metadata = { title: "Browse meal addresses" };
export default async function MapPage({ searchParams }: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = filterSchema.safeParse(Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== "")));
  const filters = parsed.success ? parsed.data : filterSchema.parse({});
  const result = await getListings(filters);
  const total = result.items.length;
  const shown = Math.min(total, visibleFrom(raw.show));
  const namedCampus = Boolean(filters.campus && filters.campus !== "other");
  return <div className="section stack address-directory">
    {(filters.when === "now" || filters.when === "soon") && <TemporalRefresh />}
    <PageTitle eyebrow="DELHI / MEAL ADDRESSES" title="FIND THE ADDRESS.">
      <p>{namedCampus && filters.campus ? `${campuses[filters.campus]}-tagged listings appear first; all other Delhi listings remain visible.` :
        filters.campus === "other" ? "Showing listings tagged Other area." :
          "Browse approved free and low-cost meals by their written venue and address. Exact map pins are unavailable until locations are verified."}</p>
    </PageTitle>
    <FilterForm filters={filters} action="/map" />
    <div className="row"><Link href={filterURL(filters)} className="btn outline">List view →</Link></div>
    <p id="serving-now-explanation" className="muted text-sm">{servingNowExplanation}</p>
    {result.unavailable ? <Unavailable /> : result.items.length ? <>
      <p className="notice info">Each marker is a <strong>neighbourhood</strong>, not a venue pin. It shows how many meals serve an area — check the written address on each listing before travelling.</p>
      <AreaMap areas={mealAreas(result.items)} active={filters.q} />
      <DiscoveryResults items={result.items.slice(0, shown)} checkedAt={result.checkedAt} />
      <LoadMore filters={filters} shown={shown} total={total} path="/map" />
    </> : <div className="empty stack-sm">
      <p>No meals match these filters.</p>
      <Link href="/map" className="text-link">Clear filters →</Link>
    </div>}
  </div>;
}
