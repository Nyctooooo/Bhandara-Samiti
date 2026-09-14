import { notFound } from "next/navigation";
import Link from "next/link";
import { adminSections, type AdminSection } from "@/lib/admin";
import { requireAdmin } from "@/lib/server/guards";
import { Unavailable } from "@/components/shell";
import { AdminEmpty, AdminSectionIntro } from "@/components/admin/dashboard";
import { formatDate, formatTime } from "@/lib/domain";
export default async function Queue({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const section = (await params).section as AdminSection;
  if (!Object.hasOwn(adminSections, section)) notFound();
  const cfg = adminSections[section];
  const search = await searchParams;
  const page = Math.min(
    1000,
    Math.max(1, Math.floor(Number(search.page) || 1)),
  );
  const status = search.status || "";
  const who = await requireAdmin();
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
  return (
    <div className="stack">
      <AdminSectionIntro
        eyebrow={`ADMIN / ${section.toUpperCase()}`}
        title={cfg.title}
        art={
          section === "reports" || section === "audit"
            ? "security"
            : section === "messages"
              ? "messages"
              : "approvals"
        }
        copy={
          section === "audit"
            ? "Authentication and moderation events, recorded as they happen."
            : section === "reports"
              ? "Review community flags and keep meal information reliable."
              : section === "messages"
                ? "Listen, respond through your usual channels, and keep enquiries organized."
                : "Review the people and places making free meals possible."
        }
      />
      {cfg.statuses.length > 0 && (
        <form className="filters">
          <label className="field">
            Status
            <select name="status" defaultValue={status}>
              <option value="">All statuses</option>
              {cfg.statuses.map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll("_", " ")}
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
                    row.reason ||
                    row.subject ||
                    `${row.action} / ${row.resource_type}`,
                )}
              </h3>
              <p className="muted">
                {formatDate(String(row.created_at))} ·{" "}
                {formatTime(String(row.created_at))}
              </p>
              {section === "audit" && (
                <>
                  <p className="mono break-all">
                    Actor: {String(row.actor_role)} /{" "}
                    {String(row.actor_id || "system")}
                    <br />
                    Resource: {String(row.resource_id || "—")}
                  </p>
                  <pre className="text-xs whitespace-pre-wrap break-all">
                    {JSON.stringify(row.metadata, null, 2)}
                  </pre>
                </>
              )}
            </div>
            {section !== "audit" && (
              <Link className="btn" href={`/admin/${section}/${row.id}`}>
                Review →
              </Link>
            )}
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
