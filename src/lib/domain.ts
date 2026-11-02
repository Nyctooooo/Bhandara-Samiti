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
export const campusReferencePoints = {
  // Campus reference points for discovery sorting, not entrances or meal pins.
  // NSUT Main on-campus reference: https://mapcarta.com/W952148766
  "nsut-main": { latitude: 28.61138, longitude: 77.03907 },
  // NSUT East: https://www.researchgate.net/publication/375573178_Smart_antennas_in_direction_finding
  "nsut-east": { latitude: 28.654470, longitude: 77.268027 },
  // NSUT West: https://mapcarta.com/W263377748
  "nsut-west": { latitude: 28.59454, longitude: 76.90874 },
  // DTU: https://mapcarta.com/W111212532
  dtu: { latitude: 28.75001, longitude: 77.11645 },
  // IGDTUW: https://mapcarta.com/W48532704
  igdtuw: { latitude: 28.66467, longitude: 77.23246 },
  // IIT Delhi: https://mapcarta.com/W283148869
  "iit-delhi": { latitude: 28.54487, longitude: 77.18978 },
  // IIIT Delhi: https://mapcarta.com/W220356974
  "iiit-delhi": { latitude: 28.54615, longitude: 77.27208 },
} satisfies Record<Exclude<keyof typeof campuses, "other">, { latitude: number; longitude: number }>;
export function campusReferencePoint(campus?: keyof typeof campuses) {
  return campus && campus !== "other" ? campusReferencePoints[campus] : null;
}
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
    title: text(1, 120),
    description: text(1, 4000),
    organizer: text(1, 160),
    venue: text(1, 160),
    address: text(1, 300),
    locality: text(1, 100),
    city: text(1, 100),
    state: text(1, 100),
    postal_code: z.string().regex(/^(?:\d{6})?$/).nullable().transform((value) => value === "" ? null : value),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    campus: campusSchema,
    category: z.enum(["bhandara", "langar", "community-meal"]),
    starts_at: z.iso.datetime({ offset: true }).nullable(),
    ends_at: z.iso.datetime({ offset: true }).nullable(),
    serving_start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).nullable().default(null),
    serving_end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).nullable().default(null),
    serving_start_time_2: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).nullable().optional(),
    serving_end_time_2: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).nullable().optional(),
    recurrence_starts_on: z.iso.date().nullable().default(null),
    recurrence_ends_on: z.iso.date().nullable().default(null),
    recurring: z.boolean(),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7),
    food: text(1, 500),
    access_info: text(1, 1000),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (v.recurring) {
      if (v.starts_at !== null || v.ends_at !== null)
        issue("starts_at", "Regular services use serving times and optional dates.");
      if (Boolean(v.serving_start_time) !== Boolean(v.serving_end_time))
        issue("serving_end_time", "Provide both serving times or leave both unverified.");
      if (Boolean(v.serving_start_time_2) !== Boolean(v.serving_end_time_2))
        issue("serving_end_time_2", "Provide both second-window times or leave both unverified.");
      if (v.serving_start_time_2 && !v.serving_start_time)
        issue("serving_start_time_2", "A second window requires a first window.");
      if (v.recurrence_starts_on && v.recurrence_ends_on && v.recurrence_ends_on < v.recurrence_starts_on)
        issue("recurrence_ends_on", "End date must be on or after start date.");
    } else {
      if (!v.starts_at) issue("starts_at", "Enter the event start date and time.");
      if (!v.ends_at) issue("ends_at", "Enter the event end date and time.");
      if (v.starts_at && v.ends_at) {
        const duration = Date.parse(v.ends_at) - Date.parse(v.starts_at);
        if (duration <= 0 || duration > 7 * 86400000)
          issue("ends_at", "End must follow start within 7 days.");
      }
      if (v.serving_start_time !== null || v.serving_end_time !== null || v.serving_start_time_2 != null || v.serving_end_time_2 != null || v.recurrence_starts_on !== null || v.recurrence_ends_on !== null)
        issue("serving_start_time", "One-time events use event timestamps.");
    }
  });
export type ListingInput = z.infer<typeof listingSchema>;
export type Listing = Omit<ListingInput, "latitude" | "longitude"> & {
  // Public listings do not expose unverified venue coordinates.
  latitude: number | null;
  longitude: number | null;
  id: string;
  slug: string;
  confirmed_at: string | null;
  serving_ended_at: string | null;
  updated_at: string;
  serving_start_time_2?: string | null;
  serving_end_time_2?: string | null;
};
export type PrivateListing = Omit<Listing, "latitude" | "longitude"> & {
  latitude: number;
  longitude: number;
  status: string;
  version: number;
  feedback: string;
  contributor_id: string;
};
export function submissionStatus(status: string) {
  return ({ pending: "Pending review", changes_requested: "Needs changes", approved: "Approved", rejected: "Rejected", draft: "Draft", cancelled: "Cancelled", archived: "Archived" } as Record<string,string>)[status] || status;
}
export const applicationSchema = z.strictObject({
  organization: text(1, 160),
  motivation: text(1, 2000),
  phone: z.string().regex(/^\+?[0-9 -]{7,20}$/),
});
export const moderatorApplicationSchema = z.strictObject({
  full_name: text(1, 120),
  email: z.email().max(254),
  city_area: text(1, 160),
  about: text(1, 2000),
  motivation: text(1, 2000),
  management_help: text(1, 2000),
  weekly_availability: z.enum(["1-2", "3-5", "6-10", "10+"]),
  languages: text(1, 300),
  experience: text(0, 2000),
  additional_info: text(0, 2000),
  acknowledged_private_information: z.literal(true),
  acknowledged_confidentiality: z.literal(true),
  acknowledged_revocation: z.literal(true),
  acknowledgement_version: z.literal("2026-09-16"),
});
export const contactSchema = z.strictObject({
  name: text(1, 100),
  email: z.email().max(254),
  subject: text(1, 150),
  message: text(1, 4000),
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
  reporter_name: text(1, 100),
  reporter_email: z.email().max(254),
  reason: z.enum(reportReasons),
  details: text(1, 2000),
});
export const filterSchema = z.object({
  q: z.string().trim().max(100).default(""),
  campus: campusSchema.optional(),
  // Neighbourhood filter. Campus tags exist in the schema but the catalogue is
  // almost entirely "other", so the working filter has to be the locality.
  area: z.string().trim().max(80).optional(),
  when: z.enum(["all", "now", "soon", "today", "upcoming"]).default("all"),
  category: z.enum(["bhandara", "langar", "community-meal"]).optional(),
  regular: z.enum(["true"]).optional(),
  date: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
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
  if (!b.recurring)
    return b.starts_at && b.ends_at
      ? [Date.parse(b.starts_at), Date.parse(b.ends_at)]
      : [Infinity, Infinity];
  if (!b.weekdays.length) return [Infinity, Infinity];
  const windows = [
    [b.serving_start_time, b.serving_end_time],
    [b.serving_start_time_2, b.serving_end_time_2],
  ].filter((pair): pair is [string, string] => Boolean(pair[0] && pair[1]));
  if (!windows.length) return [Infinity, Infinity];
  const minutes = (s: string) => {
    const [hour, minute, second = 0] = s.split(":").map(Number);
    return hour * 60 + minute + second / 60;
  };
  let next: [number, number] = [Infinity, Infinity];
  for (let offset = -1; offset <= 7; offset++) {
    const day = istDay(new Date(now.getTime() + offset * 86400000));
    if ((b.recurrence_starts_on && day < b.recurrence_starts_on) ||
        (b.recurrence_ends_on && day > b.recurrence_ends_on) ||
        !b.weekdays.includes(new Date(`${day}T00:00:00Z`).getUTCDay()))
      continue;
    for (const [startTime, endTime] of windows) {
      let duration = minutes(endTime) - minutes(startTime);
      if (duration <= 0) duration += 1440;
      const start = Date.parse(`${day}T${startTime}+05:30`);
      const end = start + duration * 60000;
      if (end > now.getTime() && start < next[0]) next = [start, end];
    }
  }
  return next;
}
export function servingStatus(b: Listing, now = new Date()) {
  if (b.recurring && !((b.serving_start_time && b.serving_end_time) ||
    (b.serving_start_time_2 && b.serving_end_time_2)))
    return "Serving time not verified";
  if (b.recurring && b.weekdays.length === 0)
    return "Recurring schedule — exact days not verified";
  const [start, end] = sessionWindow(b, now),
    t = now.getTime();
  if (b.recurring && b.recurrence_ends_on && b.recurrence_ends_on < istDay(now) &&
      !(start <= t && t < end)) return "Ended";
  if (
    b.serving_ended_at &&
    Date.parse(b.serving_ended_at) >= start &&
    Date.parse(b.serving_ended_at) <= t
  )
    return "Ended";
  if (end <= t) return "Ended";
  if (start <= t && t < end) {
    if (b.confirmed_at && Date.parse(b.confirmed_at) >= start &&
        t - Date.parse(b.confirmed_at) <= 30 * 60000 &&
        Date.parse(b.confirmed_at) <= t)
      return "Confirmed now";
    return "Scheduled now";
  }
  if (start > t && start - t <= 2 * 3600000) return "Starting soon";
  if (start !== Infinity && istDay(new Date(start)) === istDay(now))
    return "Scheduled today";
  return b.recurring ? "Regular schedule" : "Upcoming";
}
export function formatTime(value: string | null) {
  if (!value) return "Time unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(/^\d{2}:\d{2}/.test(value) ? `2000-01-01T${value}+05:30` : value));
}
export function formatServingWindows(item: Pick<Listing, "serving_start_time" | "serving_end_time" | "serving_start_time_2" | "serving_end_time_2">) {
  const windows: string[] = [];
  if (item.serving_start_time && item.serving_end_time)
    windows.push(`${formatTime(item.serving_start_time)}–${formatTime(item.serving_end_time)}`);
  if (item.serving_start_time_2 && item.serving_end_time_2)
    windows.push(`${formatTime(item.serving_start_time_2)}–${formatTime(item.serving_end_time_2)}`);
  return windows.join(" · ") || "Serving time not verified";
}
export function formatDate(value: string | null) {
  if (!value) return "Date not set";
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
export function hasValidCoordinates<T extends { latitude: number | null; longitude: number | null }>(item: T): item is T & { latitude: number; longitude: number } {
  return typeof item.latitude === "number" && Number.isFinite(item.latitude) &&
    item.latitude >= -90 && item.latitude <= 90 &&
    typeof item.longitude === "number" && Number.isFinite(item.longitude) &&
    item.longitude >= -180 && item.longitude <= 180 &&
    !(item.latitude === 0 && item.longitude === 0) &&
    // Quarantine a confirmed incorrect coordinate shared by 21 Delhi listings.
    !(item.latitude === 28.557163 && item.longitude === 77.163665);
}
export function sortByDistance(items: Listing[], point: { latitude: number; longitude: number }) {
  return [...items].sort((a, b) => {
    const first = hasValidCoordinates(a) ? distanceKm(point.latitude, point.longitude, a.latitude, a.longitude) : Infinity;
    const second = hasValidCoordinates(b) ? distanceKm(point.latitude, point.longitude, b.latitude, b.longitude) : Infinity;
    return first - second || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
  });
}
export function displayDistance(km: number) {
  return km < 1 ? `${Math.round(km * 1000 / 50) * 50} m away` : `${km.toFixed(1)} km away`;
}
export function filterListings(items: Listing[], filters: Filters, now = new Date()) {
  const today = istDay(now);
  const terms = filters.q.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const onDate = (item: Listing, date: string) => {
    if (!item.recurring) return Boolean(item.starts_at && item.ends_at &&
      istDay(new Date(item.starts_at)) <= date && istDay(new Date(item.ends_at)) >= date);
    const scheduledOn = (sessionDay: string) =>
      item.weekdays.includes(new Date(`${sessionDay}T00:00:00Z`).getUTCDay()) &&
      (!item.recurrence_starts_on || item.recurrence_starts_on <= sessionDay) &&
      (!item.recurrence_ends_on || item.recurrence_ends_on >= sessionDay);
    if (scheduledOn(date)) return true;
    const overnight = (item.serving_start_time && item.serving_end_time &&
      item.serving_end_time <= item.serving_start_time) ||
      (item.serving_start_time_2 && item.serving_end_time_2 &&
        item.serving_end_time_2 <= item.serving_start_time_2);
    if (!overnight) return false;
    const previousDay = new Date(Date.parse(`${date}T00:00:00Z`) - 86400000)
      .toISOString().slice(0, 10);
    return scheduledOn(previousDay);
  };
  const eligible = items.filter((item) => {
    if (filters.campus === "other" && item.campus !== "other") return false;
    if (
      filters.area &&
      item.locality.trim().toLocaleLowerCase() !==
        filters.area.trim().toLocaleLowerCase()
    )
      return false;
    if (filters.category && item.category !== filters.category) return false;
    if (filters.regular === "true" && !item.recurring) return false;
    if (terms.length && !terms.every((term) =>
      [item.title, item.venue, item.locality, item.city].join(" ").toLocaleLowerCase().includes(term))) return false;
    if (filters.date && !onDate(item, filters.date)) return false;
    const status = servingStatus(item, now);
    switch (filters.when) {
      case "now": return status === "Confirmed now" || status === "Scheduled now";
      case "soon": return status === "Starting soon";
      case "today": return onDate(item, today);
      case "upcoming": return item.recurring
        ? !item.recurrence_ends_on || item.recurrence_ends_on >= today
        : Boolean(item.starts_at && Date.parse(item.starts_at) > now.getTime());
      default: return item.recurring || Boolean(item.ends_at && Date.parse(item.ends_at) > now.getTime());
    }
  });
  // Campus tags can prioritize a directly associated listing, but unverified
  // map pins must not be used to imply geographic proximity.
  return eligible.sort((a, b) => {
    const aTagged = Number(Boolean(filters.campus && a.campus === filters.campus));
    const bTagged = Number(Boolean(filters.campus && b.campus === filters.campus));
    return bTagged - aTagged || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
  });
}
export function safeReturn(value: unknown) {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !/[\\\r\n]/.test(value)
    ? value
    : "/contributor";
}
