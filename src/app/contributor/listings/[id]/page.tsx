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
export default async function EditListing({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string; submitted?: string }>;
}) {
  const who = await requireMember();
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
        eyebrow={`MY LISTING / ${submissionStatus(item.status).toUpperCase()}`}
        title={editable ? "GET THE DETAILS RIGHT." : "YOUR TABLE, UP TO DATE."}
      />
      {item.feedback && (
        <p className="notice">Review feedback: {item.feedback}</p>
      )}
      {query.submitted === "1" && item.status === "pending" && <section className="notice info" role="status"><h2>Submission received</h2><p>Status: Pending review</p><div className="row"><Link className="text-link" href={`/contributor/listings/${id}`}>View submission</Link><Link className="btn" href="/contributor/new">Add another Bhandara</Link><Link className="text-link" href="/contributor">Back to contributor home</Link></div></section>}
      {editable && <p className="mono">Details → Schedule → Evidence → Review</p>}
      {editable && evidenceStep && <div id="evidence" className="form-panel stack"><EvidenceUpload listingId={id} /><div className="row"><Link className="btn outline" href={`/contributor/listings/${id}`}>← Back to details</Link><Link className="btn" href={`/contributor/listings/${id}/review`}>Continue to review →</Link></div></div>}
      <div className="workspace-grid">
        <div className="form-panel">
          {editable && !evidenceStep ? (
            <ListingEditor item={item} areas={await getAreas()} locale={await getLocale()} />
          ) : (
            <ListingDetails item={item} />
          )}
        </div>
        <aside className="aside-card">
          <h3>Listing actions</h3>
          {editable ? (
            <>
              <p>
                Save your latest edits before submitting. Photos are reviewed
                with the listing.
              </p>
              <Link className="btn" href={`/contributor/listings/${id}?step=evidence#evidence`}>
                Continue to private evidence →
              </Link>
            </>
          ) : item.status === "approved" && who.access?.contributor ? (
            <>
              <CommandButton body={{ action: "confirm", id, ended: false }}>
                Confirm serving now
              </CommandButton>
              <CommandButton body={{ action: "confirm", id, ended: true }}>
                Mark serving ended
              </CommandButton>
              <CommandButton
                body={{ action: "revise", id }}
                redirectTo="/contributor/listings/:id"
              >
                Prepare an edit →
              </CommandButton>
              <Link className="text-link" href={`/bhandaras/${item.slug}`}>
                View public listing ↗
              </Link>
            </>
          ) : item.status === "rejected" && who.access?.contributor ? (
            <CommandButton
              body={{ action: "revise", id }}
              redirectTo="/contributor/listings/:id"
            >
              Create a revised draft →
            </CommandButton>
          ) : (
            <p>This listing is {submissionStatus(item.status)}.</p>
          )}
        </aside>
      </div>
      <div className="form-panel stack">
        <h3>Listing photos</h3>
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
