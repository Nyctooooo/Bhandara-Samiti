import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireMember } from "@/lib/server/guards";
import { uuid, type PrivateListing } from "@/lib/domain";
import { PageTitle, Unavailable } from "@/components/shell";
import { ListingDetails } from "@/components/listing-details";
import { MediaManager } from "@/components/media";
import { CommandButton } from "@/components/forms";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export default async function ReviewDraft({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const who = await requireMember();
  const locale = await getLocale();
  const t = translator(locale);
  const verified = Boolean(who.access?.contributor);
  const { data, error } = await who.db
    .from("bhandaras")
    .select("*")
    .eq("id", id)
    .eq("contributor_id", who.user.id)
    .maybeSingle();
  if (error) return <Unavailable />;
  if (!data) notFound();
  const item = data as PrivateListing;
  if (!["draft", "changes_requested"].includes(item.status))
    redirect(`/contributor/listings/${id}`);
  const images = await who.db
    .from("bhandara_images")
    .select("id,alt")
    .eq("bhandara_id", id)
    .limit(5);
  const evidence = await who.db.from("submission_evidence").select("id,state").eq("bhandara_id", id);
  return (
    <div className="stack">
      <PageTitle
        eyebrow={t("STEP 5 / REVIEW YOUR SAVED DRAFT")}
        title={t("READY FOR THE TABLE?")}
      />
      <p className="notice info">
        {t("Review the saved details below. Nothing becomes public until an admin approves it.")}
      </p>
      <div className="form-panel">
        <ListingDetails item={item} locale={locale} />
      </div>
      <div className="form-panel">
        {images.error ? (
          <Unavailable />
        ) : (
          <MediaManager
            listingId={id}
            images={images.data ?? []}
            editable={false}
          />
        )}
      </div>
      <div className="notice info">{evidence.error ? "Private evidence status could not load. Return to the evidence step to retry." : `${evidence.data?.filter((photo) => photo.state === "available").length || 0} private evidence photo(s) saved for reviewers. These are never public.`}</div>
      <div className="row">
        <Link className="btn outline" href={`/contributor/listings/${id}?step=evidence#evidence`}>
          {t("← Back to evidence")}
        </Link>
        {verified ? (
          <CommandButton
            body={{ action: "submit", id, version: item.version }}
            redirectTo={`/contributor/listings/${id}?submitted=1`}
            className="btn"
          >
            {t("Submit for review →")}
          </CommandButton>
        ) : (
          <Link className="btn" href="/contributor/apply">
            {t("Get verified to submit →")}
          </Link>
        )}
      </div>
    </div>
  );
}
