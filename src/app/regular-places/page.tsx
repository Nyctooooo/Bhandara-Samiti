import { Finder } from "@/components/finder";
import { PageTitle } from "@/components/shell";
import { filterSchema } from "@/lib/domain";
import { getAreas } from "@/lib/server/data";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
import { visibleFrom } from "@/lib/pagination";

export async function generateMetadata() {
  const t = translator(await getLocale());
  return { title: t("Regular places") };
}

export default async function Regular({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const t = translator(await getLocale());
  return (
    <>
      <div className="section">
        <PageTitle
          eyebrow={t("REGULAR PLACES")}
          title={t("SOME TABLES OPEN EVERY DAY.")}
        >
          <p>
            {t("Recurring langar and community meals. A regular schedule is a plan; check the latest serving confirmation before travelling.")}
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
