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
  const evidence = await who.db
    .from("submission_evidence")
    .select("id,state,distance_meters")
    .eq("bhandara_id", id);
  // The database owns the rule, so this screen cannot promise something the
  // submit path will not do.
  const [settings, qualifies] = await Promise.all([
    who.db.from("site_settings").select("auto_verify").single(),
    who.db.rpc("evidence_publishes_automatically", { p_bhandara_id: id }),
  ]);
  const qualifiedPhoto = (evidence.data ?? []).find(
    (row) => row.state === "available" && typeof row.distance_meters === "number",
  );
  const autoVerify = Boolean(settings.data?.auto_verify) && !settings.error;
  const willPublish = Boolean(qualifies.data) && autoVerify;
  return (
    <div className="stack">
      <PageTitle
        eyebrow={t("STEP 5 / REVIEW YOUR SAVED DRAFT")}
        title={t("READY FOR THE TABLE?")}
      />
      <p className={willPublish ? "notice" : "notice info"}>
        {willPublish
          ? t(
              "Photo verified at {distance} m from the pin. Submitting publishes this listing immediately.",
              { distance: Math.round(qualifiedPhoto?.distance_meters ?? 0) },
            )
          : t(
              "Nothing becomes public until an admin approves it. A photo taken at the serving point publishes immediately.",
            )}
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
