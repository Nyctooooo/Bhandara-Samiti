import { Finder } from "@/components/finder";
import { RememberListUrl } from "@/components/back-to-listings";
import { filterSchema } from "@/lib/domain";
import { getAreas } from "@/lib/server/data";
import { visibleFrom } from "@/lib/pagination";
export const metadata = {
  title: "Find food",
  alternates: { canonical: "/bhandaras" },
};
export const dynamic = "force-dynamic";
export default async function Listings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const clean = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => v !== ""),
  );
  const result = filterSchema.safeParse(clean);
  return (
    <>
      <RememberListUrl />
      <h1 className="sr-only">Find free and low-cost meals in Delhi</h1>
      {!result.success && (
        <div className="section">
          <p className="notice error">
            Some filters were invalid. Showing all Delhi meals.
          </p>
        </div>
      )}
      <Finder
        filters={result.success ? result.data : filterSchema.parse({})}
        areas={await getAreas()}
        visible={visibleFrom(raw.show)}
        path="/bhandaras"
      />
    </>
  );
}
