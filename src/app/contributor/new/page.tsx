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
  if (!who.access?.contributor)
    return (
      <div className="notice info">
        <p>
          Your contributor account must be verified before you can add a
          listing.
        </p>
        <Link className="text-link" href="/contributor/apply">
          Apply to become a verified contributor →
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
          <ListingEditor
            regular={(await searchParams).regular === "true"}
            areas={await getAreas()}
            locale={await getLocale()}
          />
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
        </aside>
      </div>
    </div>
  );
}
