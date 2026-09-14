import Link from "next/link";
import { identity } from "@/lib/server/supabase";
import { PageTitle, Unavailable } from "@/components/shell";
import { AlertControls } from "@/components/alerts";
import { CommandButton } from "@/components/forms";
import { formatDate, formatTime } from "@/lib/domain";
export const metadata = {
  title: "Samiti alerts",
  robots: { index: false, follow: false },
};
export default async function Alerts({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const who = await identity();
  const page = Math.min(
    1000,
    Math.max(1, Math.floor(Number((await searchParams).page) || 1)),
  );
  const [preferences, inbox] = who
    ? await Promise.all([
        who.db
          .from("alert_preferences")
          .select("campus,enabled")
          .eq("user_id", who.user.id)
          .maybeSingle(),
        who.db
          .from("notifications")
          .select("id,title,created_at,read_at,bhandara_id")
          .eq("user_id", who.user.id)
          .order("created_at", { ascending: false })
          .order("id")
          .range((page - 1) * 20, page * 20),
      ])
    : [null, null];
  const ids = (inbox?.data ?? []).flatMap((n) =>
    n.bhandara_id ? [n.bhandara_id] : [],
  );
  const links =
    who && ids.length
      ? await who.db.from("public_bhandaras").select("id,slug").in("id", ids)
      : { data: [] };
  const slugs = new Map((links.data ?? []).map((b) => [b.id, b.slug]));
  return (
    <div className="section stack alerts-page">
      <PageTitle eyebrow="SAMITI ALERTS" title="GOOD FOOD. GREAT TIMING.">
        <p>
          Follow an area for new approved meals and fresh serving confirmations.
          Manage your alerts whenever you like.
        </p>
      </PageTitle>
      <div className="two">
        <div className="form-panel stack">
          <span className="eyebrow">01 / YOUR AREA &amp; PREFERENCES</span>
          {!who ? (
            <>
              <h3>Join your area’s table.</h3>
              <p>Sign in to save your area and receive updates.</p>
              <Link href="/auth/sign-in?next=/alerts" className="btn">
                Sign in for alerts →
              </Link>
            </>
          ) : preferences?.error ? (
            <Unavailable />
          ) : (
            <AlertControls
              campus={preferences?.data?.campus}
              enabled={preferences?.data?.enabled}
            />
          )}
        </div>
        <div className="poster cobalt alerts-guide">
          <span className="mono">BS / STATUS GUIDE</span>
          <h2>
            WORDS FIRST.
            <br />
            THEN GO.
          </h2>
          <dl className="status-guide">
            <div>
              <dt>SERVING NOW</dt>
              <dd>A recent confirmation during the listed session.</dd>
            </div>
            <div>
              <dt>SCHEDULE LISTED</dt>
              <dd>A timetable is not a live serving confirmation.</dd>
            </div>
            <div>
              <dt>ENDED</dt>
              <dd>Check for another meal before travelling.</dd>
            </div>
          </dl>
          <p>
            Device alerts are optional. Your updates also live here. Always
            check the latest listing before travelling.
          </p>
        </div>
      </div>
      {who && (
        <section className="stack">
          <div className="spread">
            <h2>YOUR UPDATES.</h2>
            <CommandButton body={{ action: "read-notifications" }}>
              Mark all as read
            </CommandButton>
          </div>
          {inbox?.error ? (
            <Unavailable />
          ) : !inbox?.data?.length ? (
            <p className="notice info">
              No updates yet. Follow an area above to get started.
            </p>
          ) : (
            inbox.data.slice(0, 20).map((n) => (
              <article className="review-row" key={n.id}>
                <div className="stack-sm">
                  <span className="mono">
                    {n.read_at ? "READ" : "NEW"} · {formatDate(n.created_at)} ·{" "}
                    {formatTime(n.created_at)}
                  </span>
                  <h3>{n.title}</h3>
                </div>
                <Link
                  href={
                    slugs.has(n.bhandara_id)
                      ? `/bhandaras/${slugs.get(n.bhandara_id)}`
                      : "/bhandaras"
                  }
                  className="btn outline"
                >
                  {slugs.has(n.bhandara_id)
                    ? "View this listing →"
                    : "Check nearby food →"}
                </Link>
              </article>
            ))
          )}
          <nav className="row" aria-label="Notification pages">
            {page > 1 && (
              <Link className="btn outline" href={`?page=${page - 1}`}>
                ← Previous
              </Link>
            )}
            {inbox?.data && inbox.data.length > 20 && (
              <Link className="btn outline" href={`?page=${page + 1}`}>
                Next →
              </Link>
            )}
          </nav>
        </section>
      )}
    </div>
  );
}
