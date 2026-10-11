import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ListingCard } from "../src/components/listing-card";
import { ListingDetails } from "../src/components/listing-details";
import { publicListingPrice } from "../src/lib/public-description";
import { listing } from "./fixtures";

it("uses only one explicit INR price line in the public description", () => {
  expect(publicListingPrice("Price (INR): 0.")).toBe("FREE");
  expect(publicListingPrice("Serving: 12:00–15:00\nPrice (INR): 5.")).toBe("₹5");
  expect(publicListingPrice("Serving: 12:00–15:00")).toBe("Price not verified");
  expect(publicListingPrice("Address: 5 Road\nServing: 12:00–15:00")).toBe("Price not verified");
  expect(publicListingPrice("Price (INR): 0\nPrice (INR): 5")).toBe("Price not verified");
  expect(publicListingPrice("Price (INR): unknown")).toBe("Price not verified");
});

it("shows free, paid and unverified prices on cards and details", () => {
  for (const [description, price] of [
    ["Price (INR): 0.", "FREE"],
    ["Price (INR): 5.", "₹5"],
    ["Serving: 12:00–15:00", "Price not verified"],
  ]) {
    const item = { ...listing, description };
    const card = renderToStaticMarkup(createElement(ListingCard, { item }));
    const detail = renderToStaticMarkup(createElement(ListingDetails, { item }));
    expect(card).toContain(`PRICE / ${price}`);
    expect(detail).toContain(`<dt>Price</dt><dd>${price}</dd>`);
  }
});
