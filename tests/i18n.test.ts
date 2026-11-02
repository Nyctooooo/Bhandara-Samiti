import { describe, expect, it } from "vitest";
import { normalizeLocale, translate } from "../src/lib/messages";

describe("interface language", () => {
  it("leaves English alone", () => {
    expect(translate("en", "Search")).toBe("Search");
  });

  it("translates known interface copy", () => {
    expect(translate("hi", "Search")).toBe("खोजें");
    expect(translate("hi", "Find food")).toBe("खाना खोजें");
  });

  it("falls back to English for anything untranslated", () => {
    expect(translate("hi", "Some string nobody translated")).toBe(
      "Some string nobody translated",
    );
  });

  it("fills in variables without breaking the sentence", () => {
    const hi = translate("hi", "Showing {shown} of {total} meals.", {
      shown: 6,
      total: 58,
    });
    expect(hi).toContain("6");
    expect(hi).toContain("58");
    const en = translate("en", "Showing {shown} of {total} meals.", {
      shown: 6,
      total: 58,
    });
    expect(en).toBe("Showing 6 of 58 meals.");
  });

  it("normalises unknown cookie values to English", () => {
    expect(normalizeLocale("hi")).toBe("hi");
    expect(normalizeLocale("fr")).toBe("en");
    expect(normalizeLocale(undefined)).toBe("en");
  });
});
