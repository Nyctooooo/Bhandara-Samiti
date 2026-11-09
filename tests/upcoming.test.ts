import { describe, expect, it } from "vitest";
import { isFinishedEvent, relativeDay, upcomingEvents } from "../src/lib/upcoming";
import type { Listing } from "../src/lib/domain";

function listing(overrides: Partial<Listing>): Listing {
  return {
    id: "00000000-0000-0000-0000-000000000000",
    slug: "test",
    title: "Test",
    description: "Free.",
    organizer: "Samiti",
    venue: "Hall",
    address: "Somewhere",
    locality: "Trilokpuri",
    city: "New Delhi",
    state: "Delhi",
    postal_code: null,
    latitude: 28.6,
    longitude: 77.2,
    campus: "other",
    category: "bhandara",
    starts_at: null,
    ends_at: null,
    recurring: false,
    weekdays: [],
    serving_start_time: null,
    serving_end_time: null,
    confirmed_at: null,
    serving_ended_at: null,
    status: "approved",
    version: 1,
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
    ...overrides,
  } as Listing;
}

const now = new Date("2026-11-10T10:00:00+05:30");

describe("upcoming events", () => {
  it("keeps only future one-off events, soonest first", () => {
    const items = [
      listing({ title: "Next week", starts_at: "2026-11-17T11:00:00+05:30" }),
      listing({ title: "Tomorrow", starts_at: "2026-11-11T11:00:00+05:30" }),
      listing({ title: "Yesterday", starts_at: "2026-11-09T11:00:00+05:30" }),
      listing({
        title: "Daily langar",
        recurring: true,
        serving_start_time: "12:00",
        serving_end_time: "14:00",
      }),
    ];
    expect(upcomingEvents(items, now).map((item) => item.title)).toEqual([
      "Tomorrow",
      "Next week",
    ]);
  });

  it("never treats a recurring meal as finished", () => {
    const langar = listing({ recurring: true, ends_at: "2020-01-01T00:00:00+05:30" });
    expect(isFinishedEvent(langar, now)).toBe(false);
  });

  it("honours the six hour grace window after an event ends", () => {
    const justEnded = listing({ ends_at: "2026-11-10T08:00:00+05:30" });
    const over = listing({ ends_at: "2026-11-10T02:00:00+05:30" });
    expect(isFinishedEvent(justEnded, now)).toBe(false);
    expect(isFinishedEvent(over, now)).toBe(true);
  });

  it("labels the coming days in words", () => {
    expect(relativeDay("2026-11-10T18:00:00+05:30", now)).toBe("today");
    expect(relativeDay("2026-11-11T11:00:00+05:30", now)).toBe("tomorrow");
    expect(relativeDay("2026-11-14T11:00:00+05:30", now)).toBe("in 4 days");
  });
});
