import Link from "next/link";
import { adminConfig } from "@/lib/admin-config";
import { AdminArt, type ArtKind } from "./art";
import { formatDate, formatTime } from "@/lib/domain";
export type AdminStat = {
  label: string;
  value: number | null;
  href: string;
  tone: string;
  note: string;
};
export type AdminActivity = {
  id: string;
  action: string;
  resource_type: string;
  created_at: string;
};
export type ApprovalItem = {
  id: string;
  title: string;
  venue: string;
  created_at: string;
};
export function AdminStats({ stats }: { stats: AdminStat[] }) {
  return (
    <div className="admin-stats">
      {stats.map((stat) => (
        <Link
          href={stat.href}
          className={`admin-stat tone-${stat.tone}`}
          key={stat.label}
        >
          <span className="admin-stat-label">
            {stat.label}
            <span aria-hidden="true">↗</span>
          </span>
          <strong>
            {stat.value === null ? "—" : stat.value.toLocaleString("en-IN")}
          </strong>
          <span className="admin-stat-note">
            {stat.value === null ? "Unavailable · retry shortly" : stat.note}
          </span>
        </Link>
      ))}
    </div>
  );
}
export function AdminEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-empty">
      <AdminArt kind="empty" />
      <div>
        <h3>ALL CLEAR HERE.</h3>
        <p className="muted">{children}</p>
      </div>
    </div>
  );
}
export function AdminSectionIntro({
  eyebrow,
  title,
  copy,
  art,
}: {
  eyebrow: string;
  title: string;
  copy: string;
  art: ArtKind;
}) {
  return (
    <header className="admin-section-intro">
      <div>
        <span className="mono admin-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="muted">{copy}</p>
      </div>
      <AdminArt kind={art} />
    </header>
  );
}
export function AdminDashboard({
  stats,
  pending,
  activity,
  unavailable = [],
}: {
  stats: AdminStat[];
  pending: ApprovalItem[];
  activity: AdminActivity[];
  unavailable?: string[];
}) {
  return (
    <div className="admin-dashboard">
      <section className="admin-hero">
        <div className="admin-hero-copy">
          <span className="admin-badge">THE GOOD IS IN YOUR HANDS.</span>
          <h1>
            WELCOME BACK,
            <br />
            <em>{adminConfig.displayName.toUpperCase()}.</em>
          </h1>
          <p className="admin-punchline">{adminConfig.punchline}</p>
          <p className="admin-hero-description">
            Review contributors, approve Bhandaras, handle reports, monitor
            activity, and keep the city feed accurate.
          </p>
          <div className="row">
            <Link
              className="btn admin-primary"
              href="/samiti-hq/bhandaras?status=pending"
            >
              Review approvals ↗
            </Link>
            <Link className="btn outline" href="/samiti-hq/reports?status=open">
              Open reports
            </Link>
            <Link className="text-link" href="/samiti-hq/settings">
              Site settings ↗
            </Link>
          </div>
        </div>
        <AdminArt kind="hero" hero />
        <span className="admin-hero-edition mono" aria-hidden="true">
          NYCTO / CONTROL ROOM 001
        </span>
      </section>
      <section aria-labelledby="admin-overview">
        <div className="admin-section-heading">
          <h2 id="admin-overview">THE CITY, AT A GLANCE.</h2>
          <span className="mono">CURRENT DATABASE TOTALS</span>
        </div>
        <AdminStats stats={stats} />
      </section>
      <div className="admin-panel-grid">
        <section className="admin-panel admin-approval-panel">
          <div className="admin-panel-heading">
            <span className="mono">01 / MAKE IT OFFICIAL</span>
            <Link className="text-link" href="/samiti-hq/bhandaras?status=pending">
              View queue ↗
            </Link>
          </div>
          <div className="admin-panel-feature">
            <div>
              <h2>
                GOOD THINGS.
                <br />
                YOUR GREEN LIGHT.
              </h2>
              <p>Give the next community meal its place on the table.</p>
            </div>
            <AdminArt kind="approvals" />
          </div>
          {unavailable.includes("approvals") ? (
            <p className="notice error">
              The approval queue could not be loaded. Refresh to try again.
            </p>
          ) : pending.length ? (
            <div className="admin-list">
              {pending.map((item) => (
                <Link
                  href={`/samiti-hq/bhandaras/${item.id}`}
                  className="admin-list-item"
                  key={item.id}
                >
                  <div>
                    <span className="admin-badge badge-warning">
                      Pending review
                    </span>
                    <h3>{item.title}</h3>
                    <p>
                      {item.venue} · {formatDate(item.created_at)}
                    </p>
                  </div>
                  <span className="admin-round-arrow" aria-hidden="true">
                    ↗
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <AdminEmpty>
              No pending Bhandaras. The next submission will appear here.
            </AdminEmpty>
          )}
          <Link
            className="admin-panel-bottom"
            href="/samiti-hq/contributors?status=pending"
          >
            Review contributor applications <span aria-hidden="true">↗</span>
          </Link>
        </section>
        <div className="admin-side-panels">
          <section className="admin-feature-card feature-security">
            <span className="mono">02 / KEEP IT ACCURATE</span>
            <h2>
              LESS NOISE.
              <br />
              MORE TRUST.
            </h2>
            <p>Incorrect details deserve a closer look.</p>
            <Link className="btn" href="/samiti-hq/reports?status=open">
              Review open reports ↗
            </Link>
            <AdminArt kind="security" />
          </section>
          <section className="admin-feature-card feature-messages">
            <span className="mono">03 / HEAR THEM OUT</span>
            <h2>
              YOUR CITY
              <br />
              IS TALKING.
            </h2>
            <Link className="btn" href="/samiti-hq/messages?status=open">
              Open messages ↗
            </Link>
            <AdminArt kind="messages" />
          </section>
        </div>
      </div>
      <div className="admin-bottom-grid">
        <section className="admin-panel">
          <div className="admin-section-heading">
            <h2>EVERY MOVE. ON RECORD.</h2>
            <Link className="text-link" href="/samiti-hq/audit">
              Full audit ↗
            </Link>
          </div>
          {unavailable.includes("activity") ? (
            <p className="notice error">
              Activity could not be loaded. Refresh to try again.
            </p>
          ) : activity.length ? (
            <ol className="admin-activity">
              {activity.map((event) => (
                <li key={event.id}>
                  <span className="activity-dot" aria-hidden="true" />
                  <div>
                    <strong>{event.action.replaceAll("_", " ")}</strong>
                    <p className="muted">
                      {event.resource_type.replaceAll("_", " ")}
                    </p>
                  </div>
                  <time dateTime={event.created_at}>
                    {formatDate(event.created_at)}
                    <br />
                    {formatTime(event.created_at)}
                  </time>
                </li>
              ))}
            </ol>
          ) : (
            <AdminEmpty>No activity has been recorded yet.</AdminEmpty>
          )}
        </section>
        <section className="admin-panel admin-security-summary">
          <span className="mono">ACCESS / VERIFIED</span>
          <h2>
            LOCKED IN.
            <br />
            LOOKING GOOD.
          </h2>
          <ul>
            <li>
              <span>Password sign-in</span>
              <strong>Verified</strong>
            </li>
            <li>
              <span>TOTP authenticator</span>
              <strong>Verified</strong>
            </li>
            <li>
              <span>Active admin role</span>
              <strong>Verified</strong>
            </li>
          </ul>
          <p className="muted">
            Admin sessions expire after 12 hours. Every privileged operation
            checks your access again.
          </p>
          <Link className="text-link" href="/samiti-hq/security">
            Security & session controls ↗
          </Link>
        </section>
      </div>
    </div>
  );
}
