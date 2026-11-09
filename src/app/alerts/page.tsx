import Link from "next/link";
import { identity } from "@/lib/server/supabase";
import { PageTitle, Unavailable } from "@/components/shell";
import { AlertControls } from "@/components/alerts";
import { CommandButton } from "@/components/forms";
import { formatDate, formatTime } from "@/lib/domain";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";

export async function generateMetadata() {
  const t = translator(await getLocale());
  return {
    title: t("Samiti alerts"),
    robots: { index: false, follow: false },
  };
}

export default async function Alerts({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const who = await identity();
  const t = translator(await getLocale());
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
      <PageTitle
        eyebrow={t("SAMITI ALERTS")}
        title={t("GOOD FOOD. GREAT TIMING.")}
      >
        <p>
          {t("Follow an area for new approved meals and fresh serving confirmations. Manage your alerts whenever you like.")}
        </p>
      </PageTitle>
      <div className="two">
        <div className="form-panel stack">
          <span className="eyebrow">{t("01 / YOUR AREA & PREFERENCES")}</span>
          {!who ? (
            <>
              <h3>{t("Join your area’s table.")}</h3>
              <p>{t("Sign in to save your area and receive updates.")}</p>
              <Link href="/auth/sign-in?next=/alerts" className="btn">
                {t("Sign in for alerts →")}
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
          <span className="mono">{t("BS / STATUS GUIDE")}</span>
          <h2>{t("WORDS FIRST. THEN GO.")}</h2>
          <dl className="status-guide">
            <div>
              <dt>{t("SERVING NOW")}</dt>
              <dd>{t("A recent confirmation during the listed session.")}</dd>
            </div>
            <div>
              <dt>{t("SCHEDULE LISTED")}</dt>
              <dd>{t("A timetable is not a live serving confirmation.")}</dd>
            </div>
            <div>
              <dt>{t("ENDED")}</dt>
              <dd>{t("Check for another meal before travelling.")}</dd>
            </div>
          </dl>
          <p>
            {t("Device alerts are optional. Your updates also live here. Always check the latest listing before travelling.")}
          </p>
        </div>
      </div>
      {who && (
        <section className="stack">
          <div className="spread">
            <h2>{t("YOUR UPDATES.")}</h2>
            <CommandButton body={{ action: "read-notifications" }}>
              {t("Mark all as read")}
            </CommandButton>
          </div>
          {inbox?.error ? (
            <Unavailable />
          ) : !inbox?.data?.length ? (
            <p className="notice info">
              {t("No updates yet. Follow an area above to get started.")}
            </p>
          ) : (
            inbox.data.slice(0, 20).map((n) => (
              <article className="review-row" key={n.id}>
                <div className="stack-sm">
                  <span className="mono">
                    {n.read_at ? t("READ") : t("NEW")} · {formatDate(n.created_at)} ·{" "}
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
                    ? t("View this listing →")
                    : t("Check nearby food →")}
                </Link>
              </article>
            ))
          )}
          <nav className="row" aria-label={t("Notification pages")}>
            {page > 1 && (
              <Link className="btn outline" href={`?page=${page - 1}`}>
                {t("← Previous")}
              </Link>
            )}
            {inbox?.data && inbox.data.length > 20 && (
              <Link className="btn outline" href={`?page=${page + 1}`}>
                {t("Next →")}
              </Link>
            )}
          </nav>
        </section>
      )}
    </div>
  );
}
