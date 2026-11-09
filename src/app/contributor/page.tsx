import Link from "next/link";
import { requireMember } from "@/lib/server/guards";
import { PageTitle, Unavailable } from "@/components/shell";
import { PrivateListing, formatDate, submissionStatus } from "@/lib/domain";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export default async function Workspace({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const who = await requireMember();
  const t = translator(await getLocale());
  const page = Math.min(
    1000,
    Math.max(1, Math.floor(Number((await searchParams).page) || 1)),
  );
  const [application, listings, approved, pending, drafts] = await Promise.all([
    who.db
      .from("contributors")
      .select("status,code,feedback")
      .eq("id", who.user.id)
      .maybeSingle(),
    who.db
      .from("bhandaras")
      .select("*")
      .eq("contributor_id", who.user.id)
      .order("created_at", { ascending: false })
      .order("id")
      .range((page - 1) * 12, page * 12),
    ...["approved", "pending", "draft"].map((status) =>
      who.db
        .from("bhandaras")
        .select("id", { head: true, count: "exact" })
        .eq("contributor_id", who.user.id)
        .eq("status", status),
    ),
  ]);
  if (application.error || listings.error) return <Unavailable />;
  return (
    <div className="stack">
      <PageTitle
        eyebrow={application.data?.code || t("YOUR CONTRIBUTOR WORKSPACE")}
        title={t("KEEP THE TABLE CURRENT.")}
      />
      {!application.data ? (
        <div className="notice">
          <p>{t("You haven’t applied as a contributor yet.")}</p>
          <Link className="text-link" href="/contributor/apply">
            {t("Apply now →")}
          </Link>
        </div>
      ) : application.data.status !== "verified" ? (
        <div className="notice info">
          <strong>
            {t("Contributor status: {status}", {
              status: t(submissionStatus(application.data.status)),
            })}
          </strong>
          <p>
            {application.data.feedback ||
              t("Your application is waiting for review. You’ll see the decision here and in your alerts.")}
          </p>
          <p>
            {t("You can already save up to three drafts while the application is reviewed.")}
          </p>
          <Link className="btn" href="/contributor/new">
            {t("Start a draft →")}
          </Link>
        </div>
      ) : (
        <Link className="btn" href="/contributor/new">
          {t("Add a bhandara →")}
        </Link>
      )}
      <div className="stats">
        {[
          [approved.count, "APPROVED"],
          [pending.count, "PENDING REVIEW"],
          [drafts.count, "DRAFTS"],
        ].map(([count, label]) => (
          <div className="stat" key={label}>
            <strong>{count ?? "—"}</strong>
            <span className="mono">{t(String(label))}</span>
          </div>
        ))}
      </div>
      <h2 id="submissions">{t("My submissions")}</h2>
      {!listings.data.length ? (
        <p className="notice info">
          {t("Your listings will appear here once you save your first draft.")}
        </p>
      ) : (
        listings.data.slice(0, 12).map((b: PrivateListing) => (
          <article className="review-row" key={b.id}>
            <div className="stack-sm">
              <span className="status">{t(submissionStatus(b.status))}</span>
              <h3>{b.title}</h3>
              <p className="muted">
                {b.venue} · {b.recurring ? t("Regular service") : formatDate(b.starts_at)}
              </p>
              {b.feedback && <p>{b.feedback}</p>}
            </div>
            <Link
              className="btn outline"
              href={`/contributor/listings/${b.id}`}
            >
              {t("Open listing →")}
            </Link>
          </article>
        ))
      )}
      <nav className="row" aria-label={t("Workspace pages")}>
        {page > 1 && (
          <Link className="btn outline" href={`?page=${page - 1}`}>
            {t("← Previous")}
          </Link>
        )}
        {listings.data.length > 12 && (
          <Link className="btn outline" href={`?page=${page + 1}`}>
            {t("Next →")}
          </Link>
        )}
      </nav>
    </div>
  );
}
