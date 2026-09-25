import { z } from "zod";
export const campuses = {
  "nsut-main": "NSUT Main",
  "nsut-east": "NSUT East",
  "nsut-west": "NSUT West",
  dtu: "DTU",
  igdtuw: "IGDTUW",
  "iit-delhi": "IIT Delhi",
  "iiit-delhi": "IIIT Delhi",
  other: "Other area",
} as const;
export const campusSchema = z.enum(
  Object.keys(campuses) as [
    keyof typeof campuses,
    ...(keyof typeof campuses)[],
  ],
);
export const text = (min: number, max: number) =>
  z.string().trim().min(min).max(max);
export const uuid = z.uuid();
export const listingSchema = z
  .strictObject({
    title: text(5, 120),
    description: text(20, 4000),
    organizer: text(2, 160),
    venue: text(2, 160),
    address: text(5, 300),
    locality: text(2, 100),
    city: text(2, 100),
    state: text(2, 100),
    postal_code: z.string().regex(/^\d{6}$/),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    campus: campusSchema,
    category: z.enum(["bhandara", "langar", "community-meal"]),
    starts_at: z.iso.datetime({ offset: true }),
    ends_at: z.iso.datetime({ offset: true }),
    recurring: z.boolean(),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7),
    food: text(2, 500),
    access_info: text(2, 1000),
  })
  .superRefine((v, ctx) => {
    const duration = Date.parse(v.ends_at) - Date.parse(v.starts_at);
    if (duration <= 0 || duration > 7 * 86400000)
      ctx.addIssue({
        code: "custom",
        path: ["ends_at"],
        message: "End must follow start within 7 days.",
      });
    if (v.recurring && (v.weekdays.length === 0 || duration > 86400000))
      ctx.addIssue({
        code: "custom",
        path: ["weekdays"],
        message: "Choose weekdays; regular sessions must be at most 24 hours.",
      });
  });
export type ListingInput = z.infer<typeof listingSchema>;
export type Listing = ListingInput & {
  id: string;
  slug: string;
  confirmed_at: string | null;
  serving_ended_at: string | null;
  updated_at: string;
};
export type PrivateListing = Listing & {
  status: string;
  version: number;
  feedback: string;
  contributor_id: string;
};
export function submissionStatus(status: string) {
  return ({ pending: "Pending review", changes_requested: "Needs changes", approved: "Approved", rejected: "Rejected", draft: "Draft", cancelled: "Cancelled", archived: "Archived" } as Record<string,string>)[status] || status;
}
export const applicationSchema = z.strictObject({
  organization: text(2, 160),
  motivation: text(20, 2000),
  phone: z.string().regex(/^\+?[0-9 -]{7,20}$/),
});
export const moderatorApplicationSchema = z.strictObject({
  full_name: text(2, 120),
  email: z.email().max(254),
  city_area: text(2, 160),
  about: text(20, 2000),
  motivation: text(20, 2000),
  management_help: text(20, 2000),
  weekly_availability: z.enum(["1-2", "3-5", "6-10", "10+"]),
  languages: text(2, 300),
  experience: text(0, 2000),
  additional_info: text(0, 2000),
  acknowledged_private_information: z.literal(true),
  acknowledged_confidentiality: z.literal(true),
  acknowledged_revocation: z.literal(true),
  acknowledgement_version: z.literal("2026-09-16"),
});
export const contactSchema = z.strictObject({
  name: text(2, 100),
  email: z.email().max(254),
  subject: text(3, 150),
  message: text(10, 4000),
});
export const reportReasons = [
  "incorrect information",
  "incorrect date/time",
  "incorrect location",
  "duplicate",
  "event cancelled",
  "fake listing",
  "inappropriate content",
  "other",
] as const;
export const reportSchema = z.strictObject({
  bhandara_id: uuid,
  reporter_name: text(2, 100),
  reporter_email: z.email().max(254),
  reason: z.enum(reportReasons),
  details: text(10, 2000),
});
export const filterSchema = z.object({
  q: z.string().trim().max(100).default(""),
  campus: campusSchema.optional(),
  when: z.enum(["all", "now", "soon", "today", "upcoming"]).default("all"),
  category: z.enum(["bhandara", "langar", "community-meal"]).optional(),
  regular: z.enum(["true"]).optional(),
  date: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().min(1).max(50).default(3),
});
export type Filters = z.infer<typeof filterSchema>;
export const TZ = "Asia/Kolkata";
export function istDay(now: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function sessionWindow(b: Listing, now = new Date()): [number, number] {
  if (!b.recurring || now.getTime() < Date.parse(b.starts_at))
    return [Date.parse(b.starts_at), Date.parse(b.ends_at)];
  const time = (s: string) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).format(new Date(s));
  const midnight = Date.parse(`${istDay(now)}T00:00:00+05:30`);
  const day = new Date(midnight + 19800000).getUTCDay();
  const start = Date.parse(`${istDay(now)}T${time(b.starts_at)}+05:30`);
  const duration = Date.parse(b.ends_at) - Date.parse(b.starts_at);
  if (
    b.weekdays.includes((day + 6) % 7) &&
    now.getTime() < start - 86400000 + duration
  )
    return [start - 86400000, start - 86400000 + duration];
  if (!b.weekdays.includes(day)) return [Infinity, Infinity];
  return [start, start + duration];
}
export function servingStatus(b: Listing, now = new Date()) {
  const [start, end] = sessionWindow(b, now),
    t = now.getTime();
  if (
    b.serving_ended_at &&
    Date.parse(b.serving_ended_at) >= start &&
    Date.parse(b.serving_ended_at) <= t
  )
    return "Ended";
  if (end <= t) return "Ended";
  if (
    start <= t &&
    t < end &&
    b.confirmed_at &&
    Date.parse(b.confirmed_at) >= start &&
    t - Date.parse(b.confirmed_at) <= 30 * 60000 &&
    Date.parse(b.confirmed_at) <= t
  )
    return "Serving now";
  if (start > t && start - t <= 2 * 3600000) return "Starting soon";
  if (start !== Infinity && istDay(new Date(start)) === istDay(now))
    return "Scheduled today";
  return b.recurring ? "Regular schedule" : "Upcoming";
}
export function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
export function distanceKm(a: number, b: number, c: number, d: number) {
  const r = Math.PI / 180;
  const n =
    Math.sin(((c - a) * r) / 2) ** 2 +
    Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(n), Math.sqrt(1 - n));
}
export function safeReturn(value: unknown) {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !/[\\\r\n]/.test(value)
    ? value
    : "/contributor";
}
