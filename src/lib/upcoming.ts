import type { Listing } from "./domain";

const HOUR = 3_600_000;

/** One-off bhandaras that have not started yet, soonest first. */
export function upcomingEvents(items: Listing[], now = new Date()): Listing[] {
  return items
    .filter(
      (item) =>
        !item.recurring &&
        Boolean(item.starts_at) &&
        Date.parse(item.starts_at!) > now.getTime(),
    )
    .sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!));
}

/**
 * A one-off event is finished once its end time plus a grace window has passed.
 * Recurring meals never expire this way: a daily langar is not "over".
 */
export function isFinishedEvent(
  item: Listing,
  now = new Date(),
  graceHours = 6,
): boolean {
  if (item.recurring || !item.ends_at) return false;
  return Date.parse(item.ends_at) + graceHours * HOUR < now.getTime();
}

/** "in 4 days" / "tomorrow" / "today" for an upcoming event. */
export function relativeDay(startsAt: string, now = new Date()): string {
  const start = new Date(startsAt);
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const eventDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const days = Math.round((eventDay.getTime() - dayStart.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}
