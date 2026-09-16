import Link from "next/link";
import { requireAdmin } from "@/lib/server/guards";
import { AdminSectionIntro } from "@/components/admin/dashboard";
import { Logout } from "@/components/auth";
export default async function Security() {
  await requireAdmin();
  return (
    <div className="stack">
      <AdminSectionIntro
        eyebrow="ADMIN / SECURITY"
        title="ACCESS IS EARNED."
        copy="Your current session has passed the password, active admin and authenticator checks."
        art="security"
      />
      <div className="admin-security-grid">
        {[
          [
            "01",
            "PASSWORD VERIFIED",
            "Supabase authenticated this session with your password.",
          ],
          [
            "02",
            "AUTHENTICATOR VERIFIED",
            "A TOTP factor elevated this session to AAL2.",
          ],
          [
            "03",
            "ADMIN ROLE ACTIVE",
            "Your account is authorized in the private admin registry.",
          ],
        ].map(([n, title, copy]) => (
          <article className="admin-panel stack" key={n}>
            <span className="mono admin-eyebrow">{n} / VERIFIED</span>
            <h2>{title}</h2>
            <p className="muted">{copy}</p>
          </article>
        ))}
      </div>
      <div className="admin-panel stack">
        <h2>YOU CONTROL THE SESSION.</h2>
        <p>
          Admin access lasts at most 12 hours from password sign-in. Signing out
          everywhere revokes your sessions across devices; the database checks
          live session validity before each admin operation.
        </p>
        <Logout admin />
        <Link href="/samiti-hq/audit" className="text-link">
          Review authentication and moderation events ↗
        </Link>
        <p className="muted">
          For a lost authenticator or password reset, contact the site owner
          through a trusted channel. Access recovery is managed in Supabase;
          this console does not remove MFA protections.
        </p>
      </div>
    </div>
  );
}
