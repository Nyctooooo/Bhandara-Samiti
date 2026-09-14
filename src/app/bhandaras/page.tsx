import { Finder } from "@/components/finder";
import { filterSchema } from "@/lib/domain";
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
      <h1 className="sr-only">Find nearby free meals</h1>
      {!result.success && (
        <div className="section">
          <p className="notice error">
            Some filters were invalid. Showing all nearby meals.
          </p>
        </div>
      )}
      <Finder filters={result.success ? result.data : filterSchema.parse({})} />
    </>
  );
}
