import Link from "next/link";
import { requireAdmin } from "@/lib/server/guards";
import { PageTitle, Unavailable } from "@/components/shell";
export default async function Admin() {
  const who = await requireAdmin();
  const counts = await Promise.all([
    who.db
      .from("bhandaras")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    who.db
      .from("contributors")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    who.db
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
  ]);
  return (
    <div className="stack">
      <PageTitle
        eyebrow="PRIVATE ADMIN / MFA VERIFIED"
        title="KEEP THE GOOD GOING."
      />
      {counts.some((c) => c.error) ? (
        <Unavailable />
      ) : (
        <div className="stats">
          {["LISTINGS TO REVIEW", "CONTRIBUTOR REQUESTS", "OPEN REPORTS"].map(
            (label, i) => (
              <div className="stat" key={label}>
                <strong>{counts[i].count ?? 0}</strong>
                <span className="mono">{label}</span>
              </div>
            ),
          )}
        </div>
      )}
      {[
        [
          "bhandaras",
          "Bhandaras awaiting approval",
          "Check the place, schedule and contributor before publishing.",
        ],
        [
          "contributors",
          "Contributor applications",
          "Review community information and verify the person behind each submission.",
        ],
        [
          "reports",
          "Reports from the community",
          "Resolve incorrect details, cancellations and unsafe or inappropriate listings.",
        ],
        ["messages", "Messages", "Read and resolve contact enquiries."],
      ].map(([path, title, copy]) => (
        <article className="review-row" key={path}>
          <div className="stack-sm">
            <h3>{title}</h3>
            <p className="muted">{copy}</p>
          </div>
          <Link className="btn" href={`/admin/${path}`}>
            Open queue →
          </Link>
        </article>
      ))}
    </div>
  );
}
