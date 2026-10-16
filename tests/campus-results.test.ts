import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { DiscoveryResults } from "../src/components/discovery-results";
import { listing } from "./fixtures";

it("keeps the provided address order and never renders unverified distances", () => {
  const nearDtu = { ...listing, id: "dtu-meal", slug: "dtu-meal", title: "DTU meal",
    campus: "other" as const, latitude: 28.751, longitude: 77.117 };
  const nearVisitor = { ...listing, id: "visitor-meal", slug: "visitor-meal", title: "Visitor meal",
    campus: "other" as const, latitude: 28.611, longitude: 77.031 };
  const html = renderToStaticMarkup(createElement(DiscoveryResults, {
    items: [nearVisitor, nearDtu], checkedAt: "2030-09-13T08:00:00Z",
  }));
  expect(html.indexOf("Visitor meal")).toBeLessThan(html.indexOf("DTU meal"));
  expect(html).toContain(listing.address);
  expect(html).not.toMatch(/\b\d+(?:\.\d+)? (?:m|km) away\b/);
});
