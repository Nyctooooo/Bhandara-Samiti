export const adminSections = {
  bhandaras: {
    table: "bhandaras",
    title: "LISTING REVIEW.",
    columns: "id,title,status,created_at,venue",
    statuses: [
      "pending",
      "approved",
      "changes_requested",
      "rejected",
      "draft",
      "cancelled",
      "archived",
    ],
  },
  contributors: {
    table: "contributors",
    title: "THE PEOPLE BEHIND IT.",
    columns: "id,organization,status,code,created_at",
    statuses: ["pending", "verified", "suspended", "revoked"],
  },
  reports: {
    table: "reports",
    title: "KEEP INFORMATION RIGHT.",
    columns: "id,reason,status,created_at",
    statuses: ["open", "reviewing", "resolved", "dismissed"],
  },
  messages: {
    table: "contact_messages",
    title: "LET’S HEAR THEM OUT.",
    columns: "id,subject,status,created_at",
    statuses: ["open", "read", "resolved", "archived"],
  },
  audit: {
    table: "audit_logs",
    title: "A CLEAR RECORD.",
    columns:
      "id,action,resource_type,resource_id,actor_id,actor_role,metadata,created_at",
    statuses: [],
  },
  "moderator-applications": {
    table: "moderator_applications",
    title: "MODERATOR APPLICATIONS.",
    columns: "id,full_name,status,created_at,email",
    statuses: ["NEW", "UNDER_REVIEW", "APPROVED", "REJECTED"],
  },
} as const;
export type AdminSection = keyof typeof adminSections;
