import { createRoot } from "react-dom/client";
import { AdminShell } from "../../src/components/admin/navigation";
import {
  AdminDashboard,
  AdminEmpty,
  AdminSectionIntro,
  type AdminStat,
} from "../../src/components/admin/dashboard";
import { AdminAuthFrame } from "../../src/components/admin/auth-frame";
import { AdminLoginForm } from "../../src/components/admin/login";
import { MFAForm } from "../../src/components/auth";
import { ApiForm } from "../../src/components/forms";
import { usePathname } from "./navigation";
import { ContributorFixture } from "./contributor";
import "../../src/app/globals.css";
import "../../src/app/samiti-hq/admin.css";
import "../../src/app/samiti-hq/admin-theme.css";
const stats: AdminStat[] = [
  [
    "Contributor applications",
    12,
    "contributors",
    "violet",
    "Awaiting verification",
  ],
  ["Bhandara approvals", 8, "bhandaras", "cobalt", "Ready for your review"],
  [
    "Approved Bhandaras",
    42,
    "bhandaras",
    "lime",
    "Published listings · all schedules",
  ],
  ["Open reports", 3, "reports", "pink", "Community flags to review"],
  ["Unread messages", 7, "messages", "peach", "New contact enquiries"],
  [
    "Suspended contributors",
    2,
    "contributors",
    "violet",
    "Verification currently paused",
  ],
  [
    "Notifications queued",
    18,
    "notifications",
    "peach",
    "Waiting or scheduled for retry",
  ],
  [
    "Notifications delivered",
    1284,
    "notifications",
    "lime",
    "Accepted by the push service",
  ],
].map(([label, value, path, tone, note]) => ({
  label: String(label),
  value: Number(value),
  href: `/samiti-hq/${path}`,
  tone: String(tone),
  note: String(note),
}));
const pending = [
  "Community lunch at Dwarka",
  "Sunday langar seva",
  "An evening meal for everyone",
].map((title, i) => ({
  id: `00000000-0000-4000-8000-00000000000${i}`,
  title,
  venue: [
    "Dwarka community hall",
    "Neighborhood gurudwara",
    "Rohini community kitchen",
  ][i],
  created_at: "2026-09-14T10:00:00Z",
}));
const activity = [
  "BHANDARA_APPROVED",
  "CONTRIBUTOR_VERIFIED",
  "ADMIN_MFA_VERIFIED",
  "REPORT_RESOLVED",
  "ADMIN_PASSWORD_VERIFIED",
].map((action, i) => ({
  id: String(i),
  action,
  resource_type: "moderation",
  created_at: "2026-09-14T10:00:00Z",
}));
function Fixture() {
  const path = usePathname();
  const empty = location.search.includes("empty");
  const section = path.split("/")[2] || "Overview";
  const auth = section === "login" || section === "mfa";
  if (path.startsWith("/contributor")) return <ContributorFixture />;
  return (
    <>
      <div
        style={{
          background: "#f3d698",
          color: "#221326",
          padding: "8px 16px",
          fontSize: 12,
        }}
      >
        DESIGN FIXTURE · Synthetic data · No account access or live writes
      </div>
      <div className="admin-root">
        <main id="main">
          {auth ? (
            <AdminAuthFrame
              step={
                section === "login"
                  ? "01 / IDENTITY CHECK"
                  : "02 / AUTHENTICATOR CHECK"
              }
              title={
                section === "login" ? "WELCOME TO CONTROL." : "ONE LAST CHECK."
              }
              copy="Isolated UI test with synthetic credentials and responses."
            >
              {section === "login" ? <AdminLoginForm nonce="" /> : <MFAForm />}
            </AdminAuthFrame>
          ) : (
            <AdminShell>
              {section === "Overview" ? (
                <AdminDashboard
                  stats={empty ? stats.map((s) => ({ ...s, value: 0 })) : stats}
                  pending={empty ? [] : pending}
                  activity={empty ? [] : activity}
                />
              ) : (
                <div className="stack">
                  <AdminSectionIntro
                    eyebrow={`ADMIN / ${section.toUpperCase()}`}
                    title="TAKE A CLOSER LOOK."
                    copy="Synthetic review content to check layout, controls and long text."
                    art="approvals"
                  />
                  <div className="workspace-grid">
                    <div className="form-panel stack">
                      <span className="status" data-status="pending">
                        Pending review
                      </span>
                      <h2>Community meal at the neighborhood hall</h2>
                      <p>
                        A long submission title and address should remain
                        readable on narrow screens. Everyone is welcome at the
                        table.
                      </p>
                      <AdminEmpty>No previous moderation decisions.</AdminEmpty>
                    </div>
                    <div className="form-panel">
                      <ApiForm
                        action="moderate"
                        confirmation="I reviewed the details. Apply this decision."
                        fields={[
                          {
                            name: "decision",
                            label: "Decision",
                            options: [
                              ["approved", "Approve & publish"],
                              ["changes_requested", "Request changes"],
                              ["rejected", "Reject"],
                            ],
                          },
                          {
                            name: "feedback",
                            label: "Feedback to contributor",
                            type: "textarea",
                            required: false,
                            maxLength: 2000,
                          },
                          {
                            name: "private_note",
                            label: "Private admin note",
                            type: "textarea",
                            required: false,
                            maxLength: 2000,
                          },
                        ]}
                        label="Confirm decision"
                      />
                    </div>
                  </div>
                </div>
              )}
            </AdminShell>
          )}
        </main>
      </div>
    </>
  );
}
createRoot(document.getElementById("preview")!).render(<Fixture />);
