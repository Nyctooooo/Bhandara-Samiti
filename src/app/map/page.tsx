import Link from "next/link";
import { filterSchema } from "@/lib/domain";
import { getListings } from "@/lib/server/data";
import { FilterForm, ListingCard, filterURL } from "@/components/finder";
import { PageTitle, Unavailable } from "@/components/shell";
export const metadata = { title: "Nearby map" };
export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = filterSchema.safeParse(
    Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== "")),
  );
  const f = parsed.success ? parsed.data : filterSchema.parse({});
  const r = await getListings(f);
  const lats = r.items.map((b) => b.latitude),
    lngs = r.items.map((b) => b.longitude);
  const minLat = Math.min(...lats) - 0.002,
    maxLat = Math.max(...lats) + 0.002,
    minLng = Math.min(...lngs) - 0.002,
    maxLng = Math.max(...lngs) + 0.002;
  return (
    <div className="section stack">
      <PageTitle
        eyebrow="YOUR AREA / NEARBY TABLES"
        title="GOOD FOOD, THIS WAY."
      >
        <p>
          A relative view of approved serving locations. Open a listing for
          exact walking or driving directions.
        </p>
      </PageTitle>
      <FilterForm filters={f} />
      <Link href={filterURL(f)} className="text-link">
        Switch to list view →
      </Link>
      {r.unavailable ? (
        <Unavailable />
      ) : r.items.length ? (
        <>
          <div
            className="map-panel"
            aria-label="Relative locations, north is up"
          >
            {r.items.map((b, i) => (
              <a
                href={`#location-${b.id}`}
                className="map-pin"
                key={b.id}
                style={{
                  left: `${10 + ((b.longitude - minLng) / (maxLng - minLng)) * 80}%`,
                  top: `${10 + ((maxLat - b.latitude) / (maxLat - minLat)) * 65}%`,
                }}
                aria-label={`${i + 1}: ${b.title}`}
              >
                {i + 1}
              </a>
            ))}
            <p className="map-caption">
              North ↑ · Relative positions, no street basemap · {r.items.length}{" "}
              locations on this page
            </p>
          </div>
          <div className="grid">
            {r.items.map((b, i) => (
              <div id={`location-${b.id}`} key={b.id} className="stack-sm">
                <span className="mono">LOCATION {i + 1}</span>
                <ListingCard item={b} filters={f} />
              </div>
            ))}
          </div>
          {r.hasMore && (
            <Link
              className="btn outline"
              href={filterURL(f, { page: f.page + 1 }).replace(
                "/bhandaras?",
                "/map?",
              )}
            >
              More locations →
            </Link>
          )}
        </>
      ) : (
        <p className="notice info">
          No locations match these filters. Try a different area or time.
        </p>
      )}
    </div>
  );
}
