import Link from "next/link";
import { filterSchema } from "@/lib/domain";
import { getListings } from "@/lib/server/data";
import { FilterForm, filterURL, servingNowExplanation } from "@/components/finder";
import { DiscoveryMap } from "@/components/discovery-map";
import { DiscoveryResults } from "@/components/discovery-results";
import { TemporalRefresh } from "@/components/temporal-refresh";
import { UseLocationButton } from "@/components/visitor-location";
import { PageTitle, Unavailable } from "@/components/shell";
export const metadata = { title: "Nearby map" };
export default async function MapPage({ searchParams }: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = filterSchema.safeParse(Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== "")));
  const filters = parsed.success ? parsed.data : filterSchema.parse({});
  const result = await getListings(filters);
  return <div className="section stack">
    {(filters.when === "now" || filters.when === "soon") && <TemporalRefresh />}
    <PageTitle eyebrow="DELHI / MEAL MAP" title="GOOD FOOD, THIS WAY.">
      <p>Explore approved free and low-cost meal locations. Share your location to see the nearest first.</p>
    </PageTitle>
    <FilterForm filters={filters} action="/map" />
    <p id="serving-now-explanation" className="muted text-sm">{servingNowExplanation}</p>
    <div className="row"><UseLocationButton /><Link href={filterURL(filters)} className="btn outline">List view →</Link></div>
    {result.unavailable ? <Unavailable /> : result.items.length ? <>
      <DiscoveryMap items={result.items} />
      <DiscoveryResults items={result.items} checkedAt={result.checkedAt} />
    </> : <div className="empty stack-sm">
      <p>No meals match these filters.</p>
      <Link href="/map" className="text-link">Clear filters →</Link>
    </div>}
  </div>;
}
