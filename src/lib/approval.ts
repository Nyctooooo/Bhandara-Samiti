export type ApprovalTarget =
  | { state: "open"; organization: string; createdAt: string | null }
  | { state: "used"; decision: string | null }
  | { state: "expired" }
  | { state: "closed" }
  | { state: "unknown" };

const DECISIONS = new Set(["verified", "suspended", "revoked"]);

/** Normalises the jsonb returned by public.approval_target. */
export function readApprovalTarget(raw: unknown): ApprovalTarget {
  if (!raw || typeof raw !== "object") return { state: "unknown" };
  const value = raw as Record<string, unknown>;
  switch (value.state) {
    case "open":
      if (typeof value.organization !== "string") return { state: "unknown" };
      return {
        state: "open",
        organization: value.organization,
        createdAt: typeof value.created_at === "string" ? value.created_at : null,
      };
    case "used":
      return {
        state: "used",
        decision:
          typeof value.decision === "string" && DECISIONS.has(value.decision)
            ? value.decision
            : null,
      };
    case "expired":
      return { state: "expired" };
    case "closed":
      return { state: "closed" };
    default:
      return { state: "unknown" };
  }
}
