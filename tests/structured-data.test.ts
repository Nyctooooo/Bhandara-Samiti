import { describe, expect, it } from "vitest";
import { jsonLdScript, listingJsonLd, websiteJsonLd } from "../src/lib/structured-data";
import { listing } from "./fixtures";

describe("structured data", () => {
  it("describes a listing as a food establishment with its written address", () => {
    const data = listingJsonLd(listing, "https://example.test/bhandaras/x");
    expect(data["@type"]).toBe("FoodEstablishment");
    expect(data.name).toBe(listing.title);
    expect(data.url).toBe("https://example.test/bhandaras/x");
    const address = data.address as Record<string, string>;
    expect(address.streetAddress).toBe(listing.address);
    expect(address.addressLocality).toBe(listing.locality);
    expect(address.addressCountry).toBe("IN");
    expect(address.postalCode).toBe("110078");
  });

  it("never publishes coordinates", () => {
    const data = listingJsonLd(listing, "https://example.test/x");
    const serialised = JSON.stringify(data);
    expect(serialised).not.toContain("latitude");
    expect(serialised).not.toContain("longitude");
    expect(serialised).not.toContain("28.609");
  });

  it("reports the price the page actually shows", () => {
    const free = listingJsonLd(
      { ...listing, description: "Price (INR): 0." },
      "https://example.test/x",
    );
    expect(free.priceRange).toBe("Free");
    expect(free.isAccessibleForFree).toBe(true);
    const paid = listingJsonLd(
      { ...listing, description: "Price (INR): 5." },
      "https://example.test/x",
    );
    expect(paid.priceRange).toBe("₹5");
  });

  it("escapes markup so a listing cannot break out of the script tag", () => {
    const payload = jsonLdScript({ name: "</script><script>alert(1)</script>" });
    expect(payload).not.toContain("</script>");
    expect(payload).toContain("\\u003c");
  });

  it("describes the site in both languages", () => {
    const data = websiteJsonLd("https://example.test");
    expect(data["@type"]).toBe("WebSite");
    expect(data.inLanguage).toEqual(["en-IN", "hi-IN"]);
  });
});
