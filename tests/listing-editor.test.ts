import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ListingEditor } from "../src/components/listing-editor";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/contributor/new",
}));

const areas = ["Trilokpuri", "Dwarka", "Mundka"];

describe("listing editor", () => {
  const html = renderToStaticMarkup(
    createElement(ListingEditor, { areas }),
  );

  it("is a two-step form, not five", () => {
    expect(html).toContain("Step 1 of 2");
  });

  it("offers the existing localities instead of free text", () => {
    for (const area of areas) expect(html).toContain(`value="${area}"`);
    expect(html).toContain("Other area (type it)");
    expect(html).toContain('name="locality"');
  });

  it("no longer asks for a campus, which the data never used", () => {
    expect(html).not.toContain("Nearest campus");
  });

  it("defaults the city and state so helpers type less", () => {
    expect(html).toContain('value="New Delhi"');
    expect(html).toContain('value="Delhi"');
  });

  it("marks the postal code as optional and defaults the category", () => {
    expect(html).toContain("Postal code (optional)");
    expect(html).toContain('selected=""');
  });

  it("asks for the pin on the first step so the address can be checked", () => {
    expect(html).toContain("Search address or landmark");
    expect(html).toContain('name="latitude"');
  });
});
