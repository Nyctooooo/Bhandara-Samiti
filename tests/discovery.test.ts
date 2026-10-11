import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  distanceKm, displayDistance, filterListings, filterSchema, hasValidCoordinates,
  campusReferencePoints, servingStatus, sessionWindow, sortByDistance, type Listing,
} from "../src/lib/domain";
import { filterURL } from "../src/components/finder";
import { ListingCard } from "../src/components/listing-card";
import { listing } from "./fixtures";

const now = new Date("2030-09-13T08:00:00Z"); // Friday 13:30 IST
const regular: Listing = {
  ...listing, id: "11111111-1111-4111-8111-111111111111", title: "Friday Delhi Langar",
  campus: "other", category: "langar", recurring: true, starts_at: null, ends_at: null,
  weekdays: [5], serving_start_time: "12:00", serving_end_time: "15:00",
  serving_start_time_2: "18:00", serving_end_time_2: "21:00",
  latitude: 28.62, longitude: 77.21,
};
const inactive: Listing = {
  ...regular, id: "22222222-2222-4222-8222-222222222222", title: "Evening Delhi Meal",
  serving_start_time: "20:00", serving_end_time: "22:00",
  serving_start_time_2: null, serving_end_time_2: null,
};
const unknown: Listing = {
  ...regular, id: "33333333-3333-4333-8333-333333333333", title: "Unverified Delhi Meal",
  serving_start_time: null, serving_end_time: null,
  serving_start_time_2: null, serving_end_time_2: null,
};

describe("public discovery and IST schedule", () => {
  it("has an All Delhi default and keeps explicit area, category, date and search filters", () => {
    const base = filterSchema.parse({});
    expect(base.campus).toBeUndefined();
    expect(base).not.toHaveProperty("lat");
    expect(filterListings([regular, listing], base, now)).toHaveLength(2);
    expect(filterListings([regular, listing], filterSchema.parse({ campus: "nsut-main" }), now))
      .toEqual([listing, regular]);
    expect(filterListings([regular, listing], filterSchema.parse({ category: "langar", q: "Friday Delhi" }), now))
      .toEqual([regular]);
    expect(filterListings([regular], filterSchema.parse({ date: "2030-09-14" }), now)).toEqual([]);
    expect(filterListings([regular], filterSchema.parse({ date: "2030-09-13" }), now)).toEqual([regular]);
    expect(filterURL(base)).toBe("/bhandaras");
    expect(filterURL(base, {}, "/map")).toBe("/map");
    expect(filterURL(filterSchema.parse({ campus: "nsut-main", category: "langar" })))
      .toBe("/bhandaras?campus=nsut-main&category=langar");
    expect(filterURL(base, { lat: 28.6, lng: 77.2, radius: 3 })).toBe("/bhandaras");
  });

  it("distinguishes scheduled and recently confirmed sessions, including the second window", () => {
    expect(servingStatus(regular, now)).toBe("Scheduled now");
    expect(servingStatus({ ...regular, confirmed_at: "2030-09-13T07:45:00Z" }, now)).toBe("Confirmed now");
    expect(servingStatus(regular, new Date("2030-09-13T13:00:00Z"))).toBe("Scheduled now");
    expect(servingStatus(inactive, now)).not.toBe("Scheduled now");
    expect(servingStatus(unknown, now)).toBe("Serving time not verified");
    expect(servingStatus({ ...regular, weekdays: [] }, now)).not.toBe("Scheduled now");
    expect(servingStatus({ ...regular, recurrence_starts_on: "2030-09-14" }, now)).not.toBe("Scheduled now");
    expect(servingStatus({ ...regular, recurrence_ends_on: "2030-09-12" }, now)).toBe("Ended");
    const html = renderToStaticMarkup(createElement(ListingCard, { item: regular, now }));
    expect(html).toContain("Scheduled now");
    expect(html).toContain("status live");
    expect(html).not.toContain("Confirmed now");
  });

  it("filters Serving now and Starting soon by known sessions, without inventing unknown times", () => {
    const rows = [regular, inactive, unknown];
    expect(filterListings(rows, filterSchema.parse({ when: "now" }), now).map((item) => item.id))
      .toEqual([regular.id]);
    expect(filterListings([{ ...regular, confirmed_at: "2030-09-13T07:45:00Z" }, inactive, unknown],
      filterSchema.parse({ when: "now" }), now)).toHaveLength(1);
    const beforeFirst = new Date("2030-09-13T05:30:00Z");
    expect(servingStatus(regular, beforeFirst)).toBe("Starting soon");
    expect(filterListings([regular, unknown], filterSchema.parse({ when: "soon" }), beforeFirst))
      .toEqual([regular]);
    const beforeSecond = new Date("2030-09-13T11:30:00Z");
    expect(servingStatus(regular, beforeSecond)).toBe("Starting soon");
    expect(filterListings([regular, unknown], filterSchema.parse({ when: "soon" }), beforeSecond))
      .toEqual([regular]);
  });

  it("respects IST rollover and recurrence bounds for overnight serving", () => {
    const overnight = { ...regular, serving_start_time: "23:00", serving_end_time: "02:00",
      serving_start_time_2: null, serving_end_time_2: null,
      recurrence_starts_on: "2030-09-13", recurrence_ends_on: "2030-09-13" };
    const saturdayInIst = new Date("2030-09-13T19:30:00Z");
    expect(sessionWindow(overnight, saturdayInIst)).toEqual([
      Date.parse("2030-09-13T17:30:00Z"), Date.parse("2030-09-13T20:30:00Z"),
    ]);
    expect(servingStatus(overnight, saturdayInIst)).toBe("Scheduled now");
    expect(servingStatus({ ...overnight, recurrence_starts_on: "2030-09-14", recurrence_ends_on: null },
      saturdayInIst)).not.toBe("Scheduled now");
  });

  it("includes a previous weekday's overnight session in the following IST date", () => {
    const overnight = { ...regular, weekdays: [5], serving_start_time: "23:00",
      serving_end_time: "02:00", serving_start_time_2: null, serving_end_time_2: null,
      recurrence_starts_on: "2030-09-13", recurrence_ends_on: "2030-09-13" };
    const fridayBefore = new Date("2030-09-13T17:00:00Z"); // Friday 22:30 IST
    const saturdayDuring = new Date("2030-09-13T19:30:00Z"); // Saturday 01:00 IST
    const saturdayAfter = new Date("2030-09-13T21:30:00Z"); // Saturday 03:00 IST
    expect(servingStatus(overnight, fridayBefore)).toBe("Starting soon");
    expect(filterListings([overnight], filterSchema.parse({ when: "now" }), fridayBefore)).toEqual([]);
    expect(servingStatus(overnight, saturdayDuring)).toBe("Scheduled now");
    expect(filterListings([overnight], filterSchema.parse({ when: "now" }), saturdayDuring)).toHaveLength(1);
    expect(filterListings([overnight], filterSchema.parse({ when: "today" }), saturdayDuring)).toHaveLength(1);
    expect(filterListings([overnight], filterSchema.parse({ date: "2030-09-14" }), saturdayDuring)).toHaveLength(1);
    expect(filterListings([overnight], filterSchema.parse({ date: "2030-09-15" }), saturdayDuring)).toEqual([]);
    expect(filterListings([overnight], filterSchema.parse({ when: "now" }), saturdayAfter)).toEqual([]);
    expect(filterListings([{ ...overnight, weekdays: [4] }],
      filterSchema.parse({ date: "2030-09-14" }), saturdayDuring)).toEqual([]);
    expect(filterListings([{ ...overnight, recurrence_starts_on: "2030-09-14", recurrence_ends_on: null }],
      filterSchema.parse({ date: "2030-09-14" }), saturdayDuring)).toEqual([]);
  });

  it("sorts geocoded meals nearest-first without a radius and retains missing coordinates", () => {
    const point = { latitude: 28.61, longitude: 77.20 };
    const closest = { ...regular, id: "44444444-4444-4444-8444-444444444444", title: "Closest", latitude: 28.611, longitude: 77.201 };
    const far = { ...regular, id: "55555555-5555-4555-8555-555555555555", title: "Far", latitude: 28.85, longitude: 77.35 };
    const noPin = { ...regular, id: "66666666-6666-4666-8666-666666666666", title: "No pin", latitude: null as unknown as number, longitude: null as unknown as number };
    expect(sortByDistance([noPin, far, regular, closest], point).map((item) => item.title))
      .toEqual(["Closest", "Friday Delhi Langar", "Far", "No pin"]);
    expect(distanceKm(point.latitude, point.longitude, closest.latitude, closest.longitude)).toBeCloseTo(0.148, 1);
    expect(displayDistance(0.85)).toBe("850 m away");
    expect(hasValidCoordinates(noPin)).toBe(false);
    expect(filterListings([closest, far], filterSchema.parse({ category: "langar" }), now)).toHaveLength(2);
    expect(filterListings([closest, far], filterSchema.parse({ category: "bhandara" }), now)).toHaveLength(0);
  });

  it("treats every named campus as a geographic reference, retaining other-tagged listings", () => {
    for (const [campus, reference] of Object.entries(campusReferencePoints)) {
      const near = { ...regular, id: `${campus}-near`, title: "Near", latitude: reference.latitude + 0.001,
        longitude: reference.longitude + 0.001, campus: "other" as const };
      const far = { ...regular, id: `${campus}-far`, title: "Far", latitude: 28.85,
        longitude: 77.35, campus: "other" as const };
      const noPin = { ...regular, id: `${campus}-unmapped`, title: "Unmapped",
        latitude: null as unknown as number, longitude: null as unknown as number, campus: "other" as const };
      expect(filterListings([far, noPin, near], filterSchema.parse({ campus }), now)
        .map((item) => item.id)).toEqual([near.id, far.id, noPin.id]);
    }
  });

  it("keeps search, category, date and serving filters while sorting from a campus", () => {
    const near = { ...regular, id: "near", title: "Friday community meal", latitude: 28.751,
      longitude: 77.117, campus: "other" as const };
    const far = { ...regular, id: "far", title: "Friday community meal", latitude: 28.61,
      longitude: 77.03, campus: "other" as const };
    const otherCategory = { ...near, id: "different-category", category: "bhandara" as const };
    const rows = [far, otherCategory, near];
    const filters = filterSchema.parse({ campus: "dtu", category: "langar", q: "Friday community",
      date: "2030-09-13", when: "now" });
    expect(filterListings(rows, filters, now).map((item) => item.id)).toEqual([near.id, far.id]);
    expect(filterListings(rows, { ...filters, date: "2030-09-14" }, now)).toEqual([]);
    expect(filterListings(rows, { ...filters, when: "soon" }, now)).toEqual([]);
    expect(filterListings(rows, { ...filters, q: "missing" }, now)).toEqual([]);
  });

  it("preserves All Delhi and treats legacy Other area as a tag without a center", () => {
    const tagged = { ...regular, id: "tagged", title: "Z Tagged", campus: "other" as const };
    const named = { ...regular, id: "named", title: "A Named", campus: "dtu" as const };
    expect(filterListings([tagged, named], filterSchema.parse({}), now).map((item) => item.id))
      .toEqual([named.id, tagged.id]);
    expect(filterListings([tagged, named], filterSchema.parse({ campus: "other" }), now))
      .toEqual([tagged]);
  });
});
