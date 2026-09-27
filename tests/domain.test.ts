import { describe, it, expect } from "vitest";
import {
  listingSchema,
  servingStatus,
  sessionWindow,
  safeReturn,
  distanceKm,
  filterSchema,
  applicationSchema,
  moderatorApplicationSchema,
  contactSchema,
  reportSchema,
} from "../src/lib/domain";
import { pushSchema } from "../src/lib/push";
import { listing, listingInput } from "./fixtures";
describe("Input and privilege boundaries", () => {
  it("accepts a complete listing", () =>
    expect(listingSchema.parse(listingInput)).toEqual(listingInput));
  it("allows one-character free text, rejects whitespace, and retains ceilings", () => {
    for (const field of ["title", "description", "organizer", "venue", "address", "locality", "city", "state", "food", "access_info"] as const) {
      expect(listingSchema.safeParse({ ...listingInput, [field]: "A" }).success).toBe(true);
      expect(listingSchema.safeParse({ ...listingInput, [field]: "   " }).success).toBe(false);
    }
    expect(listingSchema.safeParse({ ...listingInput, title: "A".repeat(121) }).success).toBe(false);
    expect(applicationSchema.safeParse({ organization: "A", motivation: "A", phone: "+919876543210" }).success).toBe(true);
    expect(contactSchema.safeParse({ name: "A", email: "a@example.test", subject: "A", message: "A" }).success).toBe(true);
    expect(reportSchema.safeParse({ bhandara_id: "11111111-1111-4111-8111-111111111111", reporter_name: "A", reporter_email: "a@example.test", reason: "other", details: "A" }).success).toBe(true);
    expect(moderatorApplicationSchema.safeParse({ full_name: "A", email: "a@example.test", city_area: "A", about: "A", motivation: "A", management_help: "A", weekly_availability: "1-2", languages: "A", experience: "", additional_info: "", acknowledged_private_information: true, acknowledged_confidentiality: true, acknowledged_revocation: true, acknowledgement_version: "2026-09-16" }).success).toBe(true);
  });
  for (const key of [
    "status",
    "approved_by",
    "is_admin",
    "contributor_id",
    "owner_id",
    "verified_at",
  ])
    it(`rejects mass assignment: ${key}`, () =>
      expect(
        listingSchema.safeParse({ ...listingInput, [key]: "forged" }).success,
      ).toBe(false));
  it("rejects reversed times and invalid coordinates", () => {
    expect(
      listingSchema.safeParse({
        ...listingInput,
        ends_at: listingInput.starts_at,
      }).success,
    ).toBe(false);
    expect(
      listingSchema.safeParse({ ...listingInput, latitude: 100 }).success,
    ).toBe(false);
  });
  it("requires recurring days", () =>
    expect(
      listingSchema.safeParse({ ...listingInput, recurring: true, starts_at: null, ends_at: null, serving_start_time: "12:00", serving_end_time: "15:00" }).success,
    ).toBe(false));
  it("validates recurring hours and independent date bounds", () => {
    const recurring = {
      ...listingInput, recurring: true, weekdays: [0, 3],
      starts_at: null, ends_at: null,
      serving_start_time: "12:00", serving_end_time: "15:00",
    };
    expect(listingSchema.safeParse(recurring).success).toBe(true);
    expect(listingSchema.safeParse({ ...recurring, weekdays: [0,1,2,3,4,5,6], serving_start_time: "12:41", serving_end_time: "04:41", recurrence_starts_on: null, recurrence_ends_on: null }).success).toBe(true);
    expect(listingSchema.safeParse({ ...recurring, recurrence_starts_on: "2030-09-01" }).success).toBe(true);
    expect(listingSchema.safeParse({ ...recurring, recurrence_ends_on: "2030-09-30" }).success).toBe(true);
    expect(listingSchema.safeParse({ ...recurring, serving_end_time: null }).success).toBe(false);
    expect(listingSchema.safeParse({ ...recurring, recurrence_starts_on: "2030-10-01", recurrence_ends_on: "2030-09-30" }).success).toBe(false);
  });
  it("rejects unbounded search", () =>
    expect(filterSchema.safeParse({ q: "x".repeat(101) }).success).toBe(false));
  for (const path of [
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/\n/evil",
  ])
    it(`rejects redirect ${JSON.stringify(path)}`, () =>
      expect(safeReturn(path)).toBe("/contributor"));
  it("allows internal destinations", () =>
    expect(safeReturn("/alerts")).toBe("/alerts"));
  it("blocks push SSRF", () => {
    for (const endpoint of [
      "https://127.0.0.1/x",
      "http://fcm.googleapis.com/x",
      "https://fcm.googleapis.com.evil.test/x",
      "https://fcm.googleapis.com:8443/x",
    ])
      expect(
        pushSchema.safeParse({
          endpoint,
          keys: { p256dh: "a".repeat(87), auth: "b".repeat(22) },
        }).success,
      ).toBe(false);
  });
});
describe("Serving truth and IST", () => {
  it("does not schedule a recurring service before its first date", () => {
    expect(
      sessionWindow(
        { ...listing, recurring: true, starts_at: null, ends_at: null, serving_start_time: "12:30", serving_end_time: "14:30", recurrence_starts_on: "2030-09-13", weekdays: [0, 1, 2, 3, 4, 5, 6] },
        new Date("2029-01-01T00:00:00Z"),
      ),
    ).toEqual([Infinity, Infinity]);
  });
  const now = new Date("2030-09-13T08:00:00Z");
  it("schedule is not confirmation", () =>
    expect(servingStatus(listing, now)).toBe("Scheduled today"));
  it("recent confirmation makes a scheduled session live", () =>
    expect(
      servingStatus({ ...listing, confirmed_at: "2030-09-13T07:45:00Z" }, now),
    ).toBe("Serving now"));
  it("stale and future confirmations are not live", () => {
    expect(
      servingStatus({ ...listing, confirmed_at: "2030-09-13T07:00:00Z" }, now),
    ).toBe("Scheduled today");
    expect(
      servingStatus({ ...listing, confirmed_at: "2030-09-13T08:05:00Z" }, now),
    ).toBe("Scheduled today");
  });
  it("ended overrides confirmation", () =>
    expect(
      servingStatus(
        {
          ...listing,
          confirmed_at: "2030-09-13T07:45:00Z",
          serving_ended_at: "2030-09-13T07:55:00Z",
        },
        now,
      ),
    ).toBe("Ended"));
  it("future sessions cannot be live", () =>
    expect(
      servingStatus(
        { ...listing, confirmed_at: "2030-09-13T05:45:00Z" },
        new Date("2030-09-13T06:00:00Z"),
      ),
    ).toBe("Starting soon"));
  it("recurring weekday and overnight sessions use IST", () => {
    const b = {
      ...listing,
      recurring: true,
      weekdays: [5],
      starts_at: null,
      ends_at: null,
      serving_start_time: "23:00",
      serving_end_time: "02:00",
    };
    const t = new Date("2030-09-13T19:00:00Z");
    expect(sessionWindow(b, t)).toEqual([
      Date.parse("2030-09-13T17:30:00Z"),
      Date.parse("2030-09-13T20:30:00Z"),
    ]);
    expect(
      servingStatus({ ...b, confirmed_at: "2030-09-13T18:55:00Z" }, t),
    ).toBe("Serving now");
  });
  it("geographic distance is stable", () =>
    expect(distanceKm(28.6, 77.1, 28.6, 77.1)).toBe(0));
});
