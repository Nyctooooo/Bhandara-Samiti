import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AddressLookup } from "../src/components/address-lookup";
import {
  addressSearchUrl,
  hasSpecificWrittenAddress,
  locationParts,
  writtenWhere,
} from "../src/lib/public-location";
import {
  publicListingDescription,
  publicListingPrice,
  publicListingProse,
  publicListingSourceNote,
} from "../src/lib/public-description";
import { listing } from "./fixtures";

describe("address-first public location", () => {
  it("searches a specific written address without using a stored coordinate", () => {
    const item = { ...listing, latitude: 28.557163, longitude: 77.163665,
      venue: "Gurdwara Bangla Sahib", address: "Gurdwara Bangla Sahib, near Connaught Place, New Delhi" };
    const url = addressSearchUrl(item);
    expect(url).not.toBeNull();
    const parsed = new URL(url!);
    expect(parsed.origin + parsed.pathname).toBe("https://www.google.com/maps/search/");
    expect(parsed.searchParams.get("api")).toBe("1");
    expect(parsed.searchParams.get("query")).toContain("Gurdwara Bangla Sahib");
    expect(parsed.searchParams.get("query")).toContain("Connaught Place");
    expect(url).not.toContain("28.557163");
    expect(url).not.toContain("77.163665");
    const html = renderToStaticMarkup(createElement(AddressLookup, { item }));
    expect(html).toContain("Search address on Google Maps");
    expect(html).not.toContain("Get directions");
    expect(html).not.toContain("28.557163");
  });

  it("does not link an ambiguous locality or missing address", () => {
    for (const address of ["Delhi", "Dwarka", "DDA Flats Kalkaji", ""]) {
      const item = { ...listing, venue: "Community meal", address, locality: "Dwarka" };
      expect(hasSpecificWrittenAddress(item)).toBe(false);
      expect(addressSearchUrl(item)).toBeNull();
      const html = renderToStaticMarkup(createElement(AddressLookup, { item }));
      expect(html).toContain("too broad for a reliable map search");
      expect(html).not.toContain("google.com/maps");
    }
  });
});

describe("written location is not repeated on the page", () => {
  const atal = {
    ...listing,
    title: "Atal Canteen - Opposite 25 Block Trilokpuri",
    venue: "Atal Canteen - Opposite 25 Block Trilokpuri",
    address: "Opposite 25 Block Trilokpuri",
    locality: "Trilokpuri",
    city: "Delhi",
    state: "Delhi",
    postal_code: "110007",
  };

  it("drops a venue, address and locality the title already states", () => {
    expect(locationParts(atal)).toEqual(["Delhi 110007"]);
  });

  it("keeps the actionable street address on a detail page", () => {
    expect(writtenWhere(atal)).toBe("Opposite 25 Block Trilokpuri\nDelhi 110007");
  });

  it("still lists parts the title does not state", () => {
    const item = {
      ...listing,
      title: "Community lunch",
      venue: "Community Hall",
      address: "1 Test Road, near the main gate",
      locality: "Dwarka",
      city: "New Delhi",
      state: "Delhi",
      postal_code: "110078",
    };
    expect(locationParts(item)).toEqual([
      "Community Hall",
      "1 Test Road, near the main gate",
      "Dwarka",
      "New Delhi, Delhi 110078",
    ]);
  });
});

describe("source scheduling lines are not read as current fact", () => {
  const raw =
    "Serving: 11:00-14:00 and 18:30-21:30 (August scheme-level hours)\nRecurrence: Daily lunch and dinner, scheme schedule\nPrice (INR): 5.";

  it("keeps prose out of the description paragraph", () => {
    expect(publicListingProse(raw)).toBe("");
    expect(publicListingProse("A free vegetarian lunch.\nPrice (INR): 5.")).toBe(
      "A free vegetarian lunch.",
    );
  });

  it("keeps the dated note, without repeating the price row", () => {
    const note = publicListingSourceNote(raw);
    expect(note).toContain("August scheme-level hours");
    expect(note).not.toContain("Price (INR)");
  });

  it("still prices the listing from the raw description", () => {
    expect(publicListingPrice(raw)).toBe("₹5");
    expect(publicListingDescription(raw)).toContain("Price (INR): 5.");
  });
});
