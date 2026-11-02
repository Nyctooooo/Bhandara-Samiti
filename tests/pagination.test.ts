import { describe, expect, it } from "vitest";
import { INITIAL_VISIBLE, VISIBLE_STEP, listHref, visibleFrom } from "../src/lib/pagination";
import { filterSchema } from "../src/lib/domain";

describe("listing pagination", () => {
  it("starts at six and clamps odd values", () => {
    expect(visibleFrom(undefined)).toBe(INITIAL_VISIBLE);
    expect(visibleFrom("")).toBe(INITIAL_VISIBLE);
    expect(visibleFrom("1")).toBe(INITIAL_VISIBLE);
    expect(visibleFrom("12")).toBe(12);
    expect(visibleFrom("9999")).toBe(500);
    expect(visibleFrom("nope")).toBe(INITIAL_VISIBLE);
  });

  it("keeps filters when the list grows", () => {
    const filters = filterSchema.parse({ campus: "dtu", when: "now" });
    expect(listHref(filters, INITIAL_VISIBLE)).toBe(
      "/bhandaras?campus=dtu&when=now",
    );
    expect(listHref(filters, INITIAL_VISIBLE + VISIBLE_STEP)).toBe(
      `/bhandaras?campus=dtu&when=now&show=${INITIAL_VISIBLE + VISIBLE_STEP}`,
    );
    expect(listHref(filters, 58, "/map")).toContain("show=58");
  });

  it("omits the default filter values", () => {
    const filters = filterSchema.parse({});
    expect(listHref(filters, INITIAL_VISIBLE)).toBe("/bhandaras");
  });
});
