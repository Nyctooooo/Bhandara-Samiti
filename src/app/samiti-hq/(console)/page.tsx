import { requireAdmin } from "@/lib/server/guards";
import { AdminDashboard, type AdminStat } from "@/components/admin/dashboard";
export default async function Admin() {
  const who = await requireAdmin();
  const definitions = [
    [
      "contributors",
      "pending",
      "Contributor applications",
      "violet",
      "Awaiting verification",
    ],
    [
      "bhandaras",
      "pending",
      "Bhandara approvals",
      "cobalt",
      "Ready for your review",
    ],
    [
      "bhandaras",
      "approved",
      "Approved Bhandaras",
      "lime",
      "Published listings · all schedules",
    ],
    ["reports", "open", "Open reports", "pink", "Community flags to review"],
    [
      "contact_messages",
      "open",
      "Unread messages",
      "peach",
      "New contact enquiries",
    ],
    [
      "contributors",
      "suspended",
      "Suspended contributors",
      "violet",
      "Verification currently paused",
    ],
  ];
  const [counts, delivery, pending, activity, applicationsAwaiting, applicationsTotal] = await Promise.all([
    Promise.all(
      definitions.map(([table, status]) =>
        who.db
          .from(table)
          .select("id", { count: "exact", head: true })
          .eq("status", status),
      ),
    ),
    who.db.rpc("admin_delivery_summary"),
    who.db
      .from("bhandaras")
      .select("id,title,venue,created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(3),
    who.db
      .from("audit_logs")
      .select("id,action,resource_type,created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    who.db.from("moderator_applications").select("id", { count: "exact", head: true }).in("status", ["NEW", "UNDER_REVIEW"]),
    who.db.from("moderator_applications").select("id", { count: "exact", head: true }),
  ]);
  const stats: AdminStat[] = definitions.map(
    ([table, status, label, tone, note], i) => ({
      label,
      tone,
      note,
      value: counts[i].error ? null : counts[i].count,
      href: `/samiti-hq/${table === "contact_messages" ? "messages" : table}?status=${status}`,
    }),
  );
  stats.push(
    {
      label: "Moderator applications",
      tone: "cobalt",
      value: applicationsAwaiting.error ? null : applicationsAwaiting.count,
      href: "/samiti-hq/moderator-applications",
      note: applicationsTotal.error
        ? "Awaiting owner review · total unavailable"
        : `Awaiting owner review · ${applicationsTotal.count ?? 0} total application${applicationsTotal.count === 1 ? "" : "s"}`,
    },
    {
      label: "Notifications queued",
      tone: "peach",
      value: delivery.error ? null : (delivery.data?.queued ?? null),
      href: "/samiti-hq/notifications",
      note: "Waiting or scheduled for retry",
    },
    {
      label: "Notifications delivered",
      tone: "lime",
      value: delivery.error ? null : (delivery.data?.delivered ?? null),
      href: "/samiti-hq/notifications",
      note: "Accepted by the push service",
    },
  );
  return (
    <AdminDashboard
      stats={stats}
      pending={pending.data || []}
      activity={activity.data || []}
      unavailable={[
        ...(pending.error ? ["approvals"] : []),
        ...(activity.error ? ["activity"] : []),
      ]}
    />
  );
}
