import { requireMember } from "@/lib/server/guards";
import { ListingEditor } from "@/components/listing-editor";
import { PageTitle } from "@/components/shell";
import Link from "next/link";
import { getAreas } from "@/lib/server/data";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export default async function NewListing({
  searchParams,
}: {
  searchParams: Promise<{ regular?: string }>;
}) {
  const who = await requireMember();
  const locale = await getLocale();
  const t = translator(locale);
  const { data: application, error } = await who.db
    .from("contributors")
    .select("status")
    .eq("id", who.user.id)
    .maybeSingle();
  const query = await searchParams;
  const verified = Boolean(who.access?.contributor);
  const hasApplication = Boolean(application) && !error;
  return (
    <div className="stack">
      <PageTitle
        eyebrow={t("CONTRIBUTOR / NEW LISTING")}
        title={t("MAKE ROOM AT THE TABLE.")}
      />
      {!hasApplication && (
        <p className="notice info">
          <strong>{t("One short step first.")}</strong>{" "}
          {t("Send a contributor application and you can start drafting immediately — verification only gates submitting it.")}{" "}
          <Link className="text-link" href="/contributor/apply">
            {t("Apply in a minute →")}
          </Link>
        </p>
      )}
      {hasApplication && !verified && (
        <p className="notice info">
          <strong>{t("You can start now.")}</strong>{" "}
          {t("Your application is with the Samiti; save up to three drafts while it is reviewed.")}{" "}
          <Link className="text-link" href="/contributor">
            {t("See application status →")}
          </Link>
        </p>
      )}
      <div className="workspace-grid">
        <div className="form-panel">
          {hasApplication ? (
            <ListingEditor
              regular={query.regular === "true"}
              areas={await getAreas()}
              locale={locale}
            />
          ) : (
            <p className="muted">
              {t("The listing form opens as soon as your application is in.")}
            </p>
          )}
        </div>
        <aside className="aside-card">
          <h3>{t("Two steps, then review.")}</h3>
          <p>
            {t("Add the details and the place, then the timing. Search the address to place the pin — that is what lets visitors find the door.")}
          </p>
          <p className="muted">
            {t("You can save a draft and finish later. Only staff can publish, so a typo never goes live by accident.")}
          </p>
          {hasApplication && !verified && (
            <p className="muted">
              {t("Unverified accounts can keep up to three drafts.")}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
