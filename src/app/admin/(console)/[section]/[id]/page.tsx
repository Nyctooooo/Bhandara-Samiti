import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { adminSections, type AdminSection } from "@/lib/admin";
import { uuid, type PrivateListing } from "@/lib/domain";
import { requireAdmin } from "@/lib/server/guards";
import { ApiForm, CommandButton } from "@/components/forms";
import { ListingDetails } from "@/components/listing-details";
import { PageTitle, Unavailable } from "@/components/shell";
export default async function Review({
  params,
}: {
  params: Promise<{ section: string; id: string }>;
}) {
  const { section: raw, id } = await params;
  const section = raw as AdminSection;
  if (
    !Object.hasOwn(adminSections, section) ||
    section === "audit" ||
    !uuid.safeParse(id).success
  )
    notFound();
  const who = await requireAdmin();
  const { data, error } = await who.db
    .from(adminSections[section].table)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return <Unavailable />;
  if (!data) notFound();
  return (
    <div className="stack">
      <Link href={`/admin/${section}`} className="text-link">
        ← Back to queue
      </Link>
      <PageTitle
        eyebrow={`PRIVATE ADMIN / ${section.toUpperCase()}`}
        title="TAKE A CLOSER LOOK."
      />
      {section === "bhandaras" ? (
        <ListingReview item={data as PrivateListing} />
      ) : section === "contributors" ? (
        <div className="workspace-grid">
          <div className="form-panel stack">
            <span className="status" data-status={data.status}>
              {data.status}
            </span>
            <h2>{data.organization}</h2>
            <p className="mono">{data.code}</p>
            <p className="whitespace-pre-line">{data.motivation}</p>
            <p>Verification phone: {data.phone}</p>
            <p>Previous feedback: {data.feedback || "None"}</p>
          </div>
          <div className="form-panel">
            <ApiForm
              action="contributor-status"
              extra={{ id }}
              confirmation="I have reviewed this contributor. Suspension or revocation will archive their public listings."
              fields={[
                {
                  name: "status",
                  label: "Decision",
                  options: [
                    ["verified", "Verify / reinstate"],
                    ["suspended", "Suspend"],
                    ["revoked", "Revoke verification"],
                  ],
                },
                {
                  name: "feedback",
                  label: "Reason / feedback to contributor",
                  type: "textarea",
                  minLength: 10,
                  maxLength: 2000,
                  wide: true,
                },
              ]}
              label="Confirm contributor decision"
              success="Contributor status updated."
            />
          </div>
        </div>
      ) : (
        <div className="workspace-grid">
          <div className="form-panel stack">
            <span className="status" data-status={data.status}>
              {data.status}
            </span>
            <h2>{data.subject || data.reason}</h2>
            <p className="whitespace-pre-line break-words">
              {data.message || data.details}
            </p>
            <p className="break-all">
              From: {data.name || data.reporter_name} ·{" "}
              {data.email || data.reporter_email}
            </p>
            {data.bhandara_id && (
              <Link
                href={`/admin/bhandaras/${data.bhandara_id}`}
                className="text-link"
              >
                Review reported listing →
              </Link>
            )}
          </div>
          <div className="form-panel">
            <ApiForm
              action="inbox"
              extra={{ id, kind: section }}
              fields={[
                {
                  name: "status",
                  label: "Status",
                  options: adminSections[section].statuses.map((s) => [s, s]),
                },
              ]}
              label="Update status"
            />
          </div>
        </div>
      )}
    </div>
  );
}
async function ListingReview({ item }: { item: PrivateListing }) {
  const who = await requireAdmin();
  const [images, history] = await Promise.all([
    who.db
      .from("bhandara_images")
      .select("id,alt")
      .eq("bhandara_id", item.id)
      .limit(5),
    who.db
      .from("moderation_actions")
      .select("id,decision,feedback,private_note,created_at")
      .eq("bhandara_id", item.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  return (
    <>
      <div className="workspace-grid">
        <div className="form-panel stack">
          <span className="status" data-status={item.status}>
            Review status: {item.status}
          </span>
          <ListingDetails item={item} />
          <Link
            href={`/admin/contributors/${item.contributor_id}`}
            className="text-link"
          >
            Review contributor →
          </Link>
          <div className="media-grid">
            {images.error && <Unavailable>Listing photos could not load. Retry before making a moderation decision.</Unavailable>}
            {images.data?.map((img) => (
              <Image
                key={img.id}
                src={`/api/media/${img.id}`}
                alt={img.alt}
                width={600}
                height={450}
                unoptimized
              />
            ))}
          </div>
        </div>
        <div className="form-panel stack">
          <h3>Moderation decision</h3>
          {["pending", "approved"].includes(item.status) ? (
            <ApiForm
              action="moderate"
              extra={{ id: item.id, version: item.version }}
              confirmation={`I reviewed the location, time, contributor and photos. Apply this decision to “${item.title}”.`}
              fields={[
                {
                  name: "decision",
                  label: "Decision",
                  options:
                    item.status === "pending"
                      ? [
                          ["approved", "Approve & publish"],
                          ["changes_requested", "Request changes"],
                          ["rejected", "Reject"],
                        ]
                      : [
                          ["archived", "Archive"],
                          ["cancelled", "Cancel event"],
                        ],
                },
                {
                  name: "feedback",
                  label: "Feedback shown to contributor",
                  type: "textarea",
                  required: false,
                  maxLength: 2000,
                  help: "At least 10 characters for rejection or requested changes.",
                  wide: true,
                },
                {
                  name: "private_note",
                  label: "Private admin note",
                  type: "textarea",
                  required: false,
                  maxLength: 2000,
                  wide: true,
                },
              ]}
              label="Confirm decision"
              success="Decision saved and contributor notified."
            />
          ) : (
            <p>
              Review decisions are available for pending or approved listings.
            </p>
          )}
          {item.status === "approved" && (
            <>
              <CommandButton
                body={{ action: "confirm", id: item.id, ended: false }}
              >
                Confirm serving
              </CommandButton>
              <CommandButton
                body={{ action: "confirm", id: item.id, ended: true }}
              >
                Mark serving ended
              </CommandButton>
            </>
          )}
        </div>
      </div>
      <div className="form-panel stack">
        <h3>Recent moderation history</h3>
        {history.error ? (
          <Unavailable />
        ) : history.data?.length ? (
          history.data.map((h) => (
            <article key={h.id} className="notice info">
              <strong>{h.decision}</strong>
              <p>{h.feedback}</p>
              <p>Private note: {h.private_note || "None"}</p>
            </article>
          ))
        ) : (
          <p className="muted">No moderation decisions yet.</p>
        )}
      </div>
    </>
  );
}
