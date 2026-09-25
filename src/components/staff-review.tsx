import { locationSignal } from "@/lib/evidence";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { adminSections, type AdminSection } from "@/lib/admin";
import { formatDate, formatTime, uuid, type PrivateListing } from "@/lib/domain";
import { requireAdmin, requireModerator } from "@/lib/server/guards";
import { ApiForm, CommandButton } from "@/components/forms";
import { ListingDetails } from "@/components/listing-details";
import { AdminEmpty, AdminSectionIntro } from "@/components/admin/dashboard";
import { PageTitle, Unavailable } from "@/components/shell";

export async function ReviewQueue({
  section: fixedSection,
  params,
  searchParams,
  moderation = false,
}: {
  section?: AdminSection;
  params?: Promise<{ section: string }>;
  searchParams: Promise<{ page?: string; status?: string }>;
  moderation?: boolean;
}) {
  const section = (fixedSection || (await params)?.section) as AdminSection;
  if (!Object.hasOwn(adminSections, section)) notFound();
  if (moderation && !["bhandaras", "contributors", "reports"].includes(section))
    notFound();
  const cfg = adminSections[section];
  const search = await searchParams;
  const page = Math.min(
    1000,
    Math.max(1, Math.floor(Number(search.page) || 1)),
  );
  const status = search.status || "";
  const who = await (moderation ? requireModerator() : requireAdmin());
  let query = who.db
    .from(cfg.table)
    .select(cfg.columns)
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * 20, page * 20);
  if (status && (cfg.statuses as readonly string[]).includes(status))
    query = query.eq("status", status);
  const { data, error } = await query;
  const rows = data as unknown as Record<string, unknown>[] | null;
  const base = moderation ? "/moderation" : "/samiti-hq";
  return (
    <div className="stack">
      <AdminSectionIntro
        eyebrow={`${moderation ? "MODERATION" : "ADMIN"} / ${section.toUpperCase()}`}
        title={cfg.title}
        art={section === "reports" || section === "audit" ? "security" : "approvals"}
        copy={
          section === "audit"
            ? "Authentication and moderation events, recorded as they happen."
            : section === "reports"
              ? "Review community flags and keep meal information reliable."
              : "Review the people and places making free meals possible."
        }
      />
      {cfg.statuses.length > 0 && (
        <form className="filters">
          <label className="field">
            Status
            <select name="status" defaultValue={status}>
              <option value="">All statuses</option>
              {cfg.statuses.map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <button className="btn">Filter queue</button>
        </form>
      )}
      {error ? (
        <Unavailable />
      ) : !rows?.length ? (
        <AdminEmpty>
          Nothing matches this queue. Try another status or check back after the
          next submission.
        </AdminEmpty>
      ) : (
        rows.slice(0, 20).map((row) => (
          <article className="review-row" key={String(row.id)}>
            <div className="stack-sm">
              {row.status ? (
                <span className="status" data-status={String(row.status)}>
                  {String(row.status).replaceAll("_", " ")}
                </span>
              ) : null}
              <h3>
                {String(
                  row.title ||
                    row.organization ||
                    row.full_name ||
                    row.reason ||
                    row.subject ||
                    `${row.action} / ${row.resource_type}`,
                )}
              </h3>
              <p className="muted">
                {formatDate(String(row.created_at))} · {formatTime(String(row.created_at))}
              </p>
            </div>
            <Link className="btn" href={`${base}/${section}/${row.id}`}>
              Review →
            </Link>
          </article>
        ))
      )}
      <nav className="row" aria-label="Queue pages">
        {page > 1 && (
          <Link
            className="btn outline"
            href={`?page=${page - 1}&status=${encodeURIComponent(status)}`}
          >
            ← Previous
          </Link>
        )}
        <span>Page {page}</span>
        {rows && rows.length > 20 && (
          <Link
            className="btn outline"
            href={`?page=${page + 1}&status=${encodeURIComponent(status)}`}
          >
            Next →
          </Link>
        )}
      </nav>
    </div>
  );
}

export async function StaffReview({
  params,
  moderation = false,
}: {
  params: Promise<{ section: string; id: string }>;
  moderation?: boolean;
}) {
  const { section: raw, id } = await params;
  const section = raw as AdminSection;
  const base = moderation ? "/moderation" : "/samiti-hq";
  if (moderation && !["bhandaras", "contributors", "reports"].includes(section)) notFound();
  if (
    !Object.hasOwn(adminSections, section) ||
    section === "audit" ||
    !uuid.safeParse(id).success
  )
    notFound();
  const who = await (moderation ? requireModerator() : requireAdmin());
  const { data, error } = await who.db
    .from(adminSections[section].table)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return <Unavailable />;
  if (!data) notFound();
  return (
    <div className="stack">
      <Link href={`${base}/${section}`} className="text-link">
        ← Back to queue
      </Link>
      <PageTitle
        eyebrow={`PRIVATE ADMIN / ${section.toUpperCase()}`}
        title="TAKE A CLOSER LOOK."
      />
      {section === "bhandaras" ? (
        <ListingReview item={data as PrivateListing} moderation={moderation} />
      ) : section === "moderator-applications" ? (
        <div className="workspace-grid">
          <div className="form-panel stack">
            <span className="status" data-status={data.status}>{data.status}</span>
            <h2>{data.full_name}</h2>
            <p>{data.email} · {data.city_area}</p>
            <h3>About</h3>
            <p className="whitespace-pre-line break-words">{data.about}</p>
            <h3>Why they want to help</h3>
            <p className="whitespace-pre-line break-words">{data.motivation}</p>
            <h3>How they can help</h3>
            <p className="whitespace-pre-line break-words">{data.management_help}</p>
            <p><strong>Weekly availability:</strong> {data.weekly_availability}</p>
            <p><strong>Languages:</strong> {data.languages}</p>
            {data.experience && <><h3>Relevant experience</h3><p className="whitespace-pre-line break-words">{data.experience}</p></>}
            {data.additional_info && <><h3>Additional information</h3><p className="whitespace-pre-line break-words">{data.additional_info}</p></>}
            <p className="muted">Submitted {formatDate(String(data.created_at))} · {formatTime(String(data.created_at))}</p>
          </div>
          <div className="form-panel stack">
            <h3>Owner review</h3>
            <ApiForm
              action="moderator-application"
              extra={{ id }}
              confirmation="I have reviewed this moderator application and am recording the owner decision."
              fields={[
                { name: "status", label: "Decision", value: String(data.status), options: adminSections[section].statuses.map((s) => [s, s]) },
                { name: "owner_note", label: "Private owner note", type: "textarea", required: false, maxLength: 4000, value: String(data.owner_note || ""), wide: true },
              ]}
              label="Save owner decision"
              success="Moderator application updated."
            />
            {data.status === "APPROVED" && <Link className="btn outline" href="/samiti-hq/security">Create / invite moderator →</Link>}
            <p className="muted">Approval only records the application decision. It does not create an account or grant moderator access.</p>
          </div>
        </div>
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
                href={`${base}/bhandaras/${data.bhandara_id}`}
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
async function ListingReview({ item, moderation }: { item: PrivateListing; moderation: boolean }) {
  const who = await (moderation ? requireModerator() : requireAdmin());
  const base = moderation ? "/moderation" : "/samiti-hq";
  const [images, history, evidence] = await Promise.all([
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
    who.db.from("submission_evidence").select("id,state,accuracy_meters,distance_meters,duplicate,risk_level,image_check,deleted_at").eq("bhandara_id", item.id).order("created_at", { ascending: false }).limit(10),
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
            href={`${base}/contributors/${item.contributor_id}`}
            className="text-link"
          >
            Review contributor →
          </Link>
          <section className="stack" aria-label="Private submission evidence">
            <h3>Private evidence</h3>
            {evidence.error ? <Unavailable>Evidence could not load. Retry before deciding.</Unavailable> : !evidence.data?.length ? <p>No private evidence supplied. Request more context if needed.</p> : evidence.data.map((photo) => <article key={photo.id} className="stack-sm">
              <strong>Evidence: {photo.state}</strong>
              {photo.state === "available" && <Image src={`/api/evidence/${photo.id}`} alt="Private submission evidence" width={600} height={450} unoptimized />}
              {photo.state === "available" && <p>{locationSignal(photo.distance_meters, photo.accuracy_meters)}{photo.accuracy_meters != null ? ` · Reported accuracy: ${Math.round(photo.accuracy_meters)} m` : ""}</p>}
              {photo.duplicate && <p className="notice">Possible reused evidence. A match is not proof of fraud.</p>}
              <p>Automated image verification: {photo.image_check.replaceAll("_", " ")}. Review manually.</p>
              {photo.state === "deleted" && <p>Image and capture location deleted under the retention policy.</p>}
            </article>)}
          </section>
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
          {item.status === "approved" && !moderation && (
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
