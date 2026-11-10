import { notFound } from "next/navigation";
import Link from "next/link";
import { requireMember } from "@/lib/server/guards";
import { uuid, submissionStatus, type PrivateListing } from "@/lib/domain";
import { PageTitle, Unavailable } from "@/components/shell";
import { ListingEditor } from "@/components/listing-editor";
import { ListingDetails } from "@/components/listing-details";
import { CommandButton } from "@/components/forms";
import { EvidenceUpload } from "@/components/evidence-upload";
import { MediaManager } from "@/components/media";
import { getAreas } from "@/lib/server/data";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export default async function EditListing({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string; submitted?: string }>;
}) {
  const who = await requireMember();
  const locale = await getLocale();
  const t = translator(locale);
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const { data, error } = await who.db
    .from("bhandaras")
    .select("*")
    .eq("id", id)
    .eq("contributor_id", who.user.id)
    .maybeSingle();
  if (error) return <Unavailable />;
  if (!data) notFound();
  const item = data as PrivateListing;
  const query = await searchParams;
  const evidenceStep = query.step === "evidence";
  const images = await who.db
    .from("bhandara_images")
    .select("id,alt")
    .eq("bhandara_id", id)
    .limit(5);
  // Ownership is already enforced by the query above; verification only gates
  // submission, so an unverified helper can still finish their draft.
  const editable = ["draft", "changes_requested"].includes(item.status);
  return (
    <div className="stack">
      <PageTitle
        eyebrow={`${t("MY LISTING")} / ${t(submissionStatus(item.status)).toUpperCase()}`}
        title={editable ? t("GET THE DETAILS RIGHT.") : t("YOUR TABLE, UP TO DATE.")}
      />
      {item.feedback && (
        <p className="notice">{t("Review feedback: {note}", { note: item.feedback })}</p>
      )}
      {query.submitted === "1" && item.status === "pending" && (
        <section className="notice info" role="status">
          <h2>{t("Submission received")}</h2>
          <p>{t("Status: Pending review")}</p>
          <div className="row">
            <Link className="text-link" href={`/contributor/listings/${id}`}>{t("View submission")}</Link>
            <Link className="btn" href="/contributor/new">{t("Add another bhandara")}</Link>
            <Link className="text-link" href="/contributor">{t("Back to contributor home")}</Link>
          </div>
        </section>
      )}
      {query.submitted === "1" && item.status === "approved" && (
        <section className="notice" role="status">
          <h2>{t("PUBLISHED.")}</h2>
          <p>
            {t("The photo was taken at the serving point, so this listing went live without review.")}
          </p>
          <div className="row">
            <Link className="btn" href={`/bhandaras/${item.slug}`}>{t("View public listing ↗")}</Link>
            <Link className="text-link" href="/contributor">{t("Back to contributor home")}</Link>
          </div>
        </section>
      )}
      {editable && <p className="mono">{t("Details → Schedule → Evidence → Review")}</p>}
      {editable && evidenceStep && <div id="evidence" className="form-panel stack"><EvidenceUpload listingId={id} /><div className="row"><Link className="btn outline" href={`/contributor/listings/${id}`}>{t("← Back to details")}</Link><Link className="btn" href={`/contributor/listings/${id}/review`}>{t("Continue to review →")}</Link></div></div>}
      <div className="workspace-grid">
        <div className="form-panel">
          {editable && !evidenceStep ? (
            <ListingEditor item={item} areas={await getAreas()} locale={locale} />
          ) : (
            <ListingDetails item={item} locale={locale} />
          )}
        </div>
        <aside className="aside-card">
          <h3>{t("Listing actions")}</h3>
          {editable ? (
            <>
              <p>
                {t("Save your latest edits before submitting. Photos are reviewed with the listing.")}
              </p>
              <Link className="btn" href={`/contributor/listings/${id}?step=evidence#evidence`}>
                {t("Continue to private evidence →")}
              </Link>
            </>
          ) : item.status === "approved" && who.access?.contributor ? (
            <>
              <CommandButton body={{ action: "confirm", id, ended: false }}>
                {t("Confirm serving now")}
              </CommandButton>
              <CommandButton body={{ action: "confirm", id, ended: true }}>
                {t("Mark serving ended")}
              </CommandButton>
              <CommandButton
                body={{ action: "revise", id }}
                redirectTo="/contributor/listings/:id"
              >
                {t("Prepare an edit →")}
              </CommandButton>
              <Link className="text-link" href={`/bhandaras/${item.slug}`}>
                {t("View public listing ↗")}
              </Link>
            </>
          ) : item.status === "rejected" && who.access?.contributor ? (
            <CommandButton
              body={{ action: "revise", id }}
              redirectTo="/contributor/listings/:id"
            >
              {t("Create a revised draft →")}
            </CommandButton>
          ) : (
            <p>{t("This listing is {status}.", { status: t(submissionStatus(item.status)) })}</p>
          )}
        </aside>
      </div>
      <div className="form-panel stack">
        <h3>{t("Listing photos")}</h3>
        {images.error ? (
          <Unavailable />
        ) : (
          <MediaManager
            listingId={id}
            images={images.data || []}
            editable={!!editable}
          />
        )}
      </div>
    </div>
  );
}
