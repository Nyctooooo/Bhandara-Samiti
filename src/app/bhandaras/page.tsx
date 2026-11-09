import { Finder } from "@/components/finder";
import { RememberListUrl } from "@/components/back-to-listings";
import { filterSchema } from "@/lib/domain";
import { getAreas } from "@/lib/server/data";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
import { visibleFrom } from "@/lib/pagination";

export async function generateMetadata() {
  const t = translator(await getLocale());
  return {
    title: t("Find food"),
    alternates: { canonical: "/bhandaras" },
  };
}

export const dynamic = "force-dynamic";

export default async function Listings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const t = translator(await getLocale());
  const clean = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => v !== ""),
  );
  const result = filterSchema.safeParse(clean);
  return (
    <>
      <RememberListUrl />
      <h1 className="sr-only">{t("Find free and low-cost meals in Delhi")}</h1>
      {!result.success && (
        <div className="section">
          <p className="notice error">
            {t("Some filters were invalid. Showing all Delhi meals.")}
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
