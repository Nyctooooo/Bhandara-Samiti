import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { DiscoveryResults } from "../src/components/discovery-results";
import { listing } from "./fixtures";

vi.mock("../src/components/visitor-location", () => ({
  useVisitorLocation: () => ({ point: { latitude: 28.61, longitude: 77.03 } }),
}));

it("uses the campus reference ahead of private GPS, while All areas still uses GPS", () => {
  const nearDtu = { ...listing, id: "dtu-meal", slug: "dtu-meal", title: "DTU meal",
    campus: "other" as const, latitude: 28.751, longitude: 77.117 };
  const nearVisitor = { ...listing, id: "visitor-meal", slug: "visitor-meal", title: "Visitor meal",
    campus: "other" as const, latitude: 28.611, longitude: 77.031 };
  const render = (campus?: "dtu") => renderToStaticMarkup(createElement(DiscoveryResults, {
    items: [nearVisitor, nearDtu], checkedAt: "2030-09-13T08:00:00Z", campus,
  }));
  const campusHtml = render("dtu");
  expect(campusHtml.indexOf("DTU meal")).toBeLessThan(campusHtml.indexOf("Visitor meal"));
  expect(campusHtml).toContain("from DTU");
  const visitorHtml = render();
  expect(visitorHtml.indexOf("Visitor meal")).toBeLessThan(visitorHtml.indexOf("DTU meal"));
  expect(visitorHtml).toContain("away");
  expect(visitorHtml).not.toContain("from DTU");
});
