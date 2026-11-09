import { requireMember } from "@/lib/server/guards";
import { ListingEditor } from "@/components/listing-editor";
import { PageTitle } from "@/components/shell";
import Link from "next/link";
import { getAreas } from "@/lib/server/data";
import { getLocale } from "@/lib/server/locale";
export default async function NewListing({
  searchParams,
}: {
  searchParams: Promise<{ regular?: string }>;
}) {
  const who = await requireMember();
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
        eyebrow="CONTRIBUTOR / NEW LISTING"
        title="MAKE ROOM AT THE TABLE."
      />
      {!hasApplication && (
        <p className="notice info">
          <strong>One short step first.</strong> Send a contributor application
          and you can start drafting immediately — verification only gates
          submitting it.{" "}
          <Link className="text-link" href="/contributor/apply">
            Apply in a minute →
          </Link>
        </p>
      )}
      {hasApplication && !verified && (
        <p className="notice info">
          <strong>You can start now.</strong> Your application is with the
          Samiti; save up to three drafts while it is reviewed.{" "}
          <Link className="text-link" href="/contributor">
            See application status →
          </Link>
        </p>
      )}
      <div className="workspace-grid">
        <div className="form-panel">
          {hasApplication ? (
            <ListingEditor
              regular={query.regular === "true"}
              areas={await getAreas()}
              locale={await getLocale()}
            />
          ) : (
            <p className="muted">
              The listing form opens as soon as your application is in.
            </p>
          )}
        </div>
        <aside className="aside-card">
          <h3>Two steps, then review.</h3>
          <p>
            Add the details and the place, then the timing. Search the address
            to place the pin — that is what lets visitors find the door.
          </p>
          <p className="muted">
            You can save a draft and finish later. Only staff can publish, so a
            typo never goes live by accident.
          </p>
          {hasApplication && !verified && (
            <p className="muted">
              Unverified accounts can keep up to three drafts.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
