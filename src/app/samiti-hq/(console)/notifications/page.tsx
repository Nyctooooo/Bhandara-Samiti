import { requireAdmin } from "@/lib/server/guards";
import { AdminSectionIntro, AdminStats } from "@/components/admin/dashboard";
export default async function Notifications() {
  const who = await requireAdmin();
  const { data, error } = await who.db.rpc("admin_delivery_summary");
  return (
    <div className="stack">
      <AdminSectionIntro
        eyebrow="ADMIN / NOTIFICATIONS"
        title="KEEP THE CITY IN THE LOOP."
        copy="Delivery totals for browser push notifications. Individual subscriptions stay private."
        art="messages"
      />
      <AdminStats
        stats={[
          {
            label: "Queued",
            value: error ? null : (data?.queued ?? null),
            href: "/samiti-hq/notifications",
            tone: "violet",
            note: "Waiting or scheduled for retry",
          },
          {
            label: "Delivered",
            value: error ? null : (data?.delivered ?? null),
            href: "/samiti-hq/notifications",
            tone: "lime",
            note: "Accepted by the push service",
          },
          {
            label: "Retries exhausted",
            value: error ? null : (data?.exhausted ?? null),
            href: "/samiti-hq/notifications",
            tone: "pink",
            note: "Five unsuccessful attempts",
          },
        ]}
      />
      <div className="admin-panel stack">
        <h2>DELIVERY, EXPLAINED.</h2>
        <p>
          Approvals notify people following the listing’s area. The scheduled
          delivery worker sends browser notifications and retries failures up to
          five times.
        </p>
        <p className="muted">
          Delivered means the push service accepted the notification; it does
          not confirm that someone opened it. These totals do not verify worker
          uptime. Check your hosting scheduler when queued notifications remain
          pending.
        </p>
      </div>
    </div>
  );
}
