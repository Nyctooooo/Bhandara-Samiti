export type ConfirmResponse = "serving" | "not_serving";

export type ConfirmTarget =
  | { state: "open"; title: string; venue: string; locality: string; slug: string; confirmedAt: string | null }
  | { state: "used"; response: ConfirmResponse | null }
  | { state: "expired" }
  | { state: "closed" }
  | { state: "unknown" };

export function isConfirmToken(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function isConfirmResponse(value: unknown): value is ConfirmResponse {
  return value === "serving" || value === "not_serving";
}

export function confirmUrl(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, "")}/confirm/${token}`;
}

/** Normalises the jsonb returned by public.confirmation_target. */
export function readConfirmTarget(raw: unknown): ConfirmTarget {
  if (!raw || typeof raw !== "object") return { state: "unknown" };
  const value = raw as Record<string, unknown>;
  switch (value.state) {
    case "open":
      if (typeof value.title !== "string" || typeof value.venue !== "string")
        return { state: "unknown" };
      return {
        state: "open",
        title: value.title,
        venue: value.venue,
        locality: typeof value.locality === "string" ? value.locality : "",
        slug: typeof value.slug === "string" ? value.slug : "",
        confirmedAt: typeof value.confirmed_at === "string" ? value.confirmed_at : null,
      };
    case "used":
      return {
        state: "used",
        response: isConfirmResponse(value.response) ? value.response : null,
      };
    case "expired":
      return { state: "expired" };
    case "closed":
      return { state: "closed" };
    default:
      return { state: "unknown" };
  }
}
