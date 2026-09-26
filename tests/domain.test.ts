import { describe, it, expect } from "vitest";
import {
  listingSchema,
  servingStatus,
  sessionWindow,
  safeReturn,
  distanceKm,
  filterSchema,
} from "../src/lib/domain";
import { pushSchema } from "../src/lib/push";
import { listing, listingInput } from "./fixtures";
describe("Input and privilege boundaries", () => {
  it("accepts a complete listing", () =>
    expect(listingSchema.parse(listingInput)).toEqual(listingInput));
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
