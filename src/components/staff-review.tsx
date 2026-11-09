import { locationSignal } from "@/lib/evidence";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { adminSections, type AdminSection } from "@/lib/admin";
import { formatDate, formatServingWindows, formatTime, uuid, type PrivateListing } from "@/lib/domain";
import { requireAdmin, requireModerator } from "@/lib/server/guards";
import { ApiForm, CommandButton } from "@/components/forms";
import { ListingDetails } from "@/components/listing-details";
import { CopyField } from "@/components/copy-field";
import { confirmUrl } from "@/lib/confirm";
import { origin } from "@/lib/server/supabase";
import { PageTitle, Unavailable } from "@/components/shell";

export async function ReviewQueue({
  section: fixedSection,
  params,
  searchParams,
  moderation = false,
  dashboard = false,
}: {
  section?: AdminSection;
  params?: Promise<{ section: string }>;
  searchParams: Promise<{ page?: string; status?: string }>;
  moderation?: boolean;
  dashboard?: boolean;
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
  const status = search.status || (dashboard && !moderation ? "pending" : "");
  const who = await (moderation ? requireModerator() : requireAdmin());
  const ownerDashboard = moderation ? null : await import("@/components/admin/dashboard");
  const activeBhandaraQueue = moderation && section === "bhandaras" && !status;
  let query = who.db
    .from(cfg.table)
    .select(moderation && section === "bhandaras" ? "id,title,status,created_at,updated_at,venue,locality,city,postal_code,contributor_id,recurring,weekdays,starts_at,ends_at,serving_start_time,serving_end_time,serving_start_time_2,serving_end_time_2" : cfg.columns)
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * 20, page * 20);
  if (status && (cfg.statuses as readonly string[]).includes(status))
    query = query.eq("status", status);
  else if (activeBhandaraQueue)
    query = query.in("status", ["pending", "changes_requested"]);
  const { data, error } = await query;
  const rows = data as unknown as Record<string, unknown>[] | null;
  const recentDecisions = activeBhandaraQueue
    ? await who.db.rpc("moderation_recent_terminal_queue")
    : { data: [], error: null };
  const recentRows = recentDecisions.data as unknown as {
    id: string;
    title: string;
    status: string;
    created_at: string;
    decision_at: string;
  }[] | null;
  const base = moderation ? "/moderation" : "/samiti-hq";
  const metrics = dashboard ? await Promise.all([
    who.db.from("bhandaras").select("id", { count: "exact", head: true }).eq("status", "pending"),
    who.db.from("bhandaras").select("id", { count: "exact", head: true }).eq("status", "changes_requested"),
    who.db.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    who.db.from("bhandaras").select("id", { count: "exact", head: true }).in("status", ["approved", "changes_requested", "rejected"]),
  ]) : null;
  const listingRows = moderation && section === "bhandaras" ? rows || [] : [];
  const listingIds = listingRows.map((row) => String(row.id));
  const contributorIds = [...new Set(listingRows.map((row) => String(row.contributor_id)))];
  const [contributors, evidence] = listingIds.length ? await Promise.all([
    who.db.from("contributors").select("id,organization").in("id", contributorIds),
    who.db.from("submission_evidence").select("bhandara_id,state").in("bhandara_id", listingIds).eq("state", "available"),
  ]) : [{ data: [], error: null }, { data: [], error: null }];
  const contributorNames = new Map((contributors.data || []).map((person) => [person.id, person.organization]));
  const evidenceIds = new Set((evidence.data || []).map((photo) => photo.bhandara_id));
  return (
    <div className={moderation ? "moderation-workspace" : "stack"}>
      {moderation ? <header className="moderation-hero">
        <div><span className="mono">MODERATION DESK / BHANDARA SAMITI STAFF WORKSPACE</span><h1>{dashboard ? "KEEP THE FEED ACCURATE." : cfg.title}</h1><p>Check the details. Protect the trust behind every meal.</p></div>
        <div className="moderation-grid-mark" aria-hidden="true" />
      </header> : ownerDashboard && <ownerDashboard.AdminSectionIntro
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
      />}
      {metrics && <section className="moderation-metrics" aria-label="Moderation overview">
        {(["Pending Bhandaras", "Needs changes", "Open reports", "Reviewed listings"] as const).map((label, index) => (
          <Link className="moderation-metric" key={label} href={["/moderation/bhandaras?status=pending", "/moderation/bhandaras?status=changes_requested", "/moderation/reports?status=open", "/moderation/bhandaras?status=approved"][index]}>
            <span>{label} ↗</span><strong>{metrics[index].error ? "—" : metrics[index].count ?? 0}</strong>
          </Link>
        ))}
      </section>}
      {moderation && <div className="moderation-queue-heading"><div><span className="mono">LIVE WORK / {section.toUpperCase()}</span><h2>REVIEW QUEUE</h2></div><nav aria-label="Moderation sections"><Link href="/moderation">Bhandaras</Link><Link href="/moderation/reports">Reports</Link><Link href="/moderation/contributors">Contributors</Link></nav></div>}
      {cfg.statuses.length > 0 && (
        <form className="filters">
          <label className="field">
            Status
            <select name="status" defaultValue={status}>
              <option value="">{activeBhandaraQueue ? "Active queue" : "All statuses"}</option>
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
      {activeBhandaraQueue && <section className="stack" aria-label="Recent terminal moderation decisions">
        <div><span className="mono">RECENTLY COMPLETED / LAST HOUR</span><h3>Recent decisions</h3></div>
        {recentDecisions.error ? <Unavailable>Recent decisions could not be loaded.</Unavailable> : recentRows?.length ? recentRows.map((decision) => (
          <article className="review-row" key={decision.id}>
            <div className="stack-sm"><span className="status" data-status={decision.status}>{decision.status.replaceAll("_", " ")}</span><h4>{decision.title}</h4><p className="muted">Decision recorded {formatDate(decision.decision_at)} · {formatTime(decision.decision_at)}</p></div>
            <Link className="btn outline" href={`/moderation/bhandaras/${decision.id}`}>View record →</Link>
          </article>
        )) : <p className="muted">No terminal decisions in the last hour.</p>}
      </section>}
      {error ? (
        <Unavailable />
      ) : !rows?.length ? (
        moderation ? <div className="moderation-empty"><h3>ALL CLEAR.</h3><p>No {section === "bhandaras" ? "Bhandaras" : section} currently need review in this queue. Check another status or return later.</p></div> : ownerDashboard && <ownerDashboard.AdminEmpty>Nothing matches this queue. Try another status or check back after the next submission.</ownerDashboard.AdminEmpty>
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
              {moderation && section === "bhandaras" && <div className="moderation-row-meta">
                <span>{String(row.venue)} · {String(row.locality)}, {String(row.city)}</span>
                <span>Contributor: {contributorNames.get(String(row.contributor_id)) || "Unavailable"}</span>
                <span>{row.recurring ? `Regular · ${formatServingWindows({ serving_start_time: String(row.serving_start_time ?? "") || null, serving_end_time: String(row.serving_end_time ?? "") || null, serving_start_time_2: String(row.serving_start_time_2 ?? "") || null, serving_end_time_2: String(row.serving_end_time_2 ?? "") || null })}${row.serving_start_time && row.serving_end_time ? " IST" : ""}` : `One-time · ${formatDate(String(row.starts_at))} ${formatTime(String(row.starts_at))} IST`}</span>
                {!row.postal_code && <span>PIN not available</span>}
                {Boolean(row.recurring) && Array.isArray(row.weekdays) && row.weekdays.length === 0 && <span>Exact recurring days not verified</span>}
                <span>Evidence: {evidence.error ? "unavailable" : evidenceIds.has(String(row.id)) ? "available" : "not supplied"}</span>
                <span>Updated {formatDate(String(row.updated_at))}</span>
              </div>}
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
  // Owners get a one-tap approval link for a pending application; moderators do
  // not, and it is minted lazily so no row exists for other sections.
  const approvalLink =
    !moderation && section === "contributors" && data.status === "pending"
      ? await who.db.rpc("mint_approval_link", { p_contributor_id: id })
      : null;
  return (
    <div className="stack">
      <Link href={`${base}/${section}`} className="text-link">
        ← Back to queue
      </Link>
      {moderation ? <header className="moderation-review-heading"><span className="mono">MODERATION DESK / {section.toUpperCase()}</span><h1>REVIEW THE DETAILS.</h1><p>Check the submission and evidence before recording a decision.</p></header> : <PageTitle eyebrow={`PRIVATE ADMIN / ${section.toUpperCase()}`} title="TAKE A CLOSER LOOK." />}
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
            {approvalLink?.data && (
              <section className="stack-sm" aria-label="One-tap approval link">
                <h3>One-tap approval link</h3>
                <p className="muted text-sm">
                  Approve from a phone without opening the console. The link
                  works once, expires in 14 days, and only marks this
                  application verified — it grants no publishing rights.
                </p>
                <CopyField value={`${origin()}/approve/${approvalLink.data}`} />
              </section>
            )}
            {approvalLink?.error && (
              <p className="muted text-sm">
                Approval links start working after migration 202611100001 is
                applied.
              </p>
            )}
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
                  minLength: 1,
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
  const [images, history, evidence, contributor] = await Promise.all([
    who.db
      .from("bhandara_images")
      .select("id,alt")
      .eq("bhandara_id", item.id)
      .limit(5),
    moderation
      ? who.db.rpc("moderation_history", { listing_id: item.id })
      : who.db.from("moderation_actions").select("id,decision,feedback,private_note,created_at")
          .eq("bhandara_id", item.id).order("created_at", { ascending: false }).limit(10),
    who.db.from("submission_evidence").select("id,state,accuracy_meters,distance_meters,duplicate,risk_level,image_check,deleted_at").eq("bhandara_id", item.id).order("created_at", { ascending: false }).limit(10),
    who.db.from("contributors").select("organization,trust").eq("id", item.contributor_id).maybeSingle(),
  ]);
  const historyRows = history.data as unknown as { id: string; decision: string; feedback: string; private_note?: string }[] | null;
  // Owners can hand a host a one-tap link; moderators cannot mint one.
  const confirmLink = moderation
    ? null
    : await who.db.rpc("mint_confirmation_link", { p_listing_id: item.id });
  return (
    <>
      <div className="workspace-grid">
        <div className="form-panel stack">
          {moderation && <><span className="mono">01 / SUBMISSION OVERVIEW</span><p className="muted">Contributor: {contributor.data?.organization || "Unavailable"} · Trust: {contributor.data?.trust || "Unavailable"}</p></>}
          <span className="status" data-status={item.status}>
            Review status: {item.status}
          </span>
          <ListingDetails item={item} />
          {confirmLink?.data && (
            <section className="stack-sm" aria-label="Host confirmation link">
              <h3>Host confirmation link</h3>
              <p className="muted text-sm">
                Send this to the host. One tap records “still serving” without
                an account, and the link works once.
              </p>
              <CopyField value={confirmUrl(origin(), String(confirmLink.data))} />
            </section>
          )}
          {confirmLink?.error && (
            <p className="muted text-sm">
              Confirmation links start working after migration
              202611030002 is applied.
            </p>
          )}
          {(!item.postal_code || (item.recurring && (!item.serving_start_time || !item.serving_end_time || item.weekdays.length === 0))) && <section className="stack-sm" aria-label="Information to verify">
            <h3>Information to verify</h3>
            {!item.postal_code && <p>PIN not available</p>}
            {item.recurring && (!item.serving_start_time || !item.serving_end_time) && <p>Serving time not verified</p>}
            {item.recurring && item.weekdays.length === 0 && <p>Exact recurring days not verified</p>}
          </section>}
          {!moderation && <Link
            href={`${base}/contributors/${item.contributor_id}`}
            className="text-link"
          >
            Review contributor →
          </Link>}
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
          {moderation && <span className="mono">02 / REVIEW ACTIONS</span>}
          <h3>Moderation decision</h3>
          {["pending", "approved"].includes(item.status) ? (
            <ApiForm
              key={`${item.id}:${item.status}:${item.version}`}
              action="moderate"
              extra={{ id: item.id, version: item.version }}
              confirmation={`I reviewed the location, time, contributor and photos. Apply this decision to “${item.title}”.`}
              fields={[
                {
                  name: "decision",
                  label: "Decision",
                  value: item.status === "approved" ? "" : undefined,
                  options:
                    item.status === "pending"
                      ? [
                          ["approved", "Approve & publish"],
                          ["changes_requested", "Request changes"],
                          ["rejected", "Reject"],
                        ]
                      : [
                          ["", "Choose an action…"],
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
                  help: "A reason is required for rejection or requested changes.",
                  wide: true,
                },
                {
                  name: "private_note",
                  label: moderation ? "Staff review note" : "Private admin note",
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
        ) : historyRows?.length ? (
          historyRows.map((h) => (
            <article key={h.id} className="notice info">
              <strong>{h.decision}</strong>
              <p>{h.feedback}</p>
              {!moderation && <p>Private note: {h.private_note || "None"}</p>}
            </article>
          ))
        ) : (
          <p className="muted">No moderation decisions yet.</p>
        )}
      </div>
    </>
  );
}
