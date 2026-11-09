import { filterSchema, type Listing } from "@/lib/domain";
import { getListings } from "@/lib/server/data";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
import { DiscoveryResults } from "@/components/discovery-results";
import { LoadMore } from "@/components/finder";
import { PageTitle } from "@/components/shell";
import { visibleFrom } from "@/lib/pagination";
import { upcomingEvents } from "@/lib/upcoming";

export async function generateMetadata() {
  const t = translator(await getLocale());
  return {
    title: t("Upcoming bhandaras"),
    description: t(
      "One-off bhandaras and community meals coming up in Delhi, soonest first. Check the date, time and address before you go.",
    ),
    alternates: { canonical: "/upcoming" },
  };
}

export const dynamic = "force-dynamic";

export default async function Upcoming({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  const result = await getListings(filterSchema.parse({}));
  const events = upcomingEvents(result.items as Listing[]);
  const shown = Math.min(events.length, visibleFrom(raw.show));

  return (
    <div className="section stack">
      <PageTitle
        eyebrow={t("DELHI / WHAT IS COMING")}
        title={t("UPCOMING BHANDARAS.")}
      >
        <p>
          {t("One-off meals, soonest first. A recurring langar or canteen lives in Find food; this page is for dates.")}
        </p>
      </PageTitle>
      {events.length === 0 ? (
        <p className="notice info" role="status">
          {t("No one-off bhandaras are listed ahead of today. Recurring meals are always in Find food.")}
        </p>
      ) : (
        <>
          <DiscoveryResults
            items={events.slice(0, shown)}
            checkedAt={result.checkedAt}
            locale={locale}
          />
          <LoadMore
            filters={filterSchema.parse({})}
            shown={shown}
            total={events.length}
            path="/upcoming"
            locale={locale}
          />
        </>
      )}
    </div>
  );
}
