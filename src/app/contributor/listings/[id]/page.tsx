import { notFound } from "next/navigation";
import Link from "next/link";
import { requireMember } from "@/lib/server/guards";
import { uuid, type PrivateListing } from "@/lib/domain";
import { PageTitle, Unavailable } from "@/components/shell";
import { ListingEditor } from "@/components/listing-editor";
import { ListingDetails } from "@/components/listing-details";
import { CommandButton } from "@/components/forms";
import { MediaManager } from "@/components/media";
export default async function EditListing({
  params,
}: {
  params: Promise<{ id: string }>;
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
  const images = await who.db
    .from("bhandara_images")
    .select("id,alt")
    .eq("bhandara_id", id)
    .limit(5);
  const editable =
    who.access?.contributor &&
    ["draft", "changes_requested"].includes(item.status);
  return (
    <div className="stack">
      <PageTitle
        eyebrow={`MY LISTING / ${item.status.replaceAll("_", " ").toUpperCase()}`}
        title={editable ? "GET THE DETAILS RIGHT." : "YOUR TABLE, UP TO DATE."}
      />
      {item.feedback && (
        <p className="notice">Review feedback: {item.feedback}</p>
      )}
      <div className="workspace-grid">
        <div className="form-panel">
          {editable ? (
            <ListingEditor item={item} />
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
              <Link className="btn" href={`/contributor/listings/${id}/review`}>
                Review saved draft →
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
            <p>This listing is {item.status.replaceAll("_", " ")}.</p>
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
