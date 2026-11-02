import { Finder } from "@/components/finder";
import { PageTitle } from "@/components/shell";
import { filterSchema } from "@/lib/domain";
import { getAreas } from "@/lib/server/data";
import { visibleFrom } from "@/lib/pagination";
export const metadata = { title: "Regular places" };
export default async function Regular({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  return (
    <>
      <div className="section">
        <PageTitle eyebrow="REGULAR PLACES" title="SOME TABLES OPEN EVERY DAY.">
          <p>
            Recurring langar and community meals. A regular schedule is a plan;
            check the latest serving confirmation before travelling.
          </p>
        </PageTitle>
      </div>
      <Finder
        filters={filterSchema.parse({ regular: "true" })}
        areas={await getAreas()}
        visible={visibleFrom(raw.show)}
        path="/regular-places"
      />
    </>
  );
}
