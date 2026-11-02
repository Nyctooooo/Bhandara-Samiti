import type { Listing } from "./domain";
import { publicListingPrice } from "./public-description";

export type JsonLd = Record<string, unknown>;

/**
 * Schema.org description of a public listing. Coordinates are deliberately
 * absent: the site does not publish venue positions it cannot verify.
 */
export function listingJsonLd(item: Listing, url: string): JsonLd {
  const price = publicListingPrice(item.description);
  const amount = price === "FREE" ? "0" : price.startsWith("₹") ? price.slice(1) : null;
  const organizer = (item.organizer ?? "").split(";")[0]?.trim();
  return {
    "@context": "https://schema.org",
    "@type": "FoodEstablishment",
    name: item.title,
    url,
    ...(item.food ? { description: item.food } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: item.address,
      addressLocality: item.locality,
      addressRegion: item.state,
      ...(item.postal_code ? { postalCode: item.postal_code } : {}),
      addressCountry: "IN",
    },
    ...(amount !== null
      ? { priceRange: amount === "0" ? "Free" : `₹${amount}` }
      : {}),
    ...(organizer
      ? { provider: { "@type": "Organization", name: organizer } }
      : {}),
    isAccessibleForFree: amount === "0",
    inLanguage: ["en-IN", "hi-IN"],
  };
}

export function websiteJsonLd(origin: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Bhandara Samiti",
    url: origin,
    description:
      "Find free and low-cost bhandaras, langar and community meals in Delhi.",
    inLanguage: ["en-IN", "hi-IN"],
  };
}

/**
 * Serialises JSON-LD for a <script> tag. Escaping `<` means a listing title or
 * address containing "</script>" cannot break out of the element.
 */
export function jsonLdScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
