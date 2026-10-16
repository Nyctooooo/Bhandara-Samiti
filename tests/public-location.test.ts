import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AddressLookup } from "../src/components/address-lookup";
import { addressSearchUrl, hasSpecificWrittenAddress } from "../src/lib/public-location";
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
