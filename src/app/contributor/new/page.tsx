import { requireMember } from "@/lib/server/guards";
import { ListingEditor } from "@/components/listing-editor";
import { PageTitle } from "@/components/shell";
import Link from "next/link";
export default async function NewListing({
  searchParams,
}: {
  searchParams: Promise<{ regular?: string }>;
}) {
  const who = await requireMember();
  if (!who.access?.contributor)
    return (
      <div className="notice info">
        <p>
          Your contributor account must be verified before you can add a
          listing.
        </p>
        <Link className="text-link" href="/contributor">
          View application status →
        </Link>
      </div>
    );
  return (
    <div className="stack">
      <PageTitle
        eyebrow="CONTRIBUTOR / NEW LISTING"
        title="MAKE ROOM AT THE TABLE."
      />
      <div className="workspace-grid">
        <div className="form-panel">
          <ListingEditor regular={(await searchParams).regular === "true"} />
        </div>
        <aside className="aside-card">
          <h3>A useful listing is a clear one.</h3>
          <p>
            Use an exact address and serving time. Add a landmark and let
            visitors know what to expect.
          </p>
          <p className="muted">
            All form times use Indian Standard Time, even if your device is in
            another timezone.
          </p>
        </aside>
      </div>
    </div>
  );
}
