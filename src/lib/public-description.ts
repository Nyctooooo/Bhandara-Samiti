const auditLabel = /(Workbook record:|Evidence type:|Evidence date\/freshness:|Unverified fields\/limitations:|Source locator:|Web checked on:|Source URLs:)/i;
const visitorLine = /^(Serving|Recurrence|Price \(INR\)):/i;

export function publicListingDescription(description: string) {
  if (!auditLabel.test(description)) return description;
  return description.split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => visitorLine.test(line) && !auditLabel.test(line))
    .join("\n");
}

/**
 * The imported description mixes visitor prose with scheduling metadata. The
 * schedule and price already render as structured rows, so only prose belongs
 * in the description paragraph.
 */
export function publicListingProse(description: string) {
  return publicListingDescription(description)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !visitorLine.test(line))
    .join("\n");
}

/**
 * Scheduling lines from the source dataset, kept as a labelled note so a
 * month-stamped detail ("April assigned food vendor") is not read as current
 * fact. The price is excluded because it has its own row.
 */
export function publicListingSourceNote(description: string) {
  return publicListingDescription(description)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^(Serving|Recurrence):/i.test(line))
    .join("\n");
}

export function publicListingPrice(description: string): string {
  const priceLines = publicListingDescription(description).split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^Price \(INR\):/i.test(line));
  if (priceLines.length !== 1) return "Price not verified";
  const match = /^Price \(INR\):\s*(\d+(?:\.\d{1,2})?)\.?$/i.exec(priceLines[0]);
  if (!match) return "Price not verified";
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return "Price not verified";
  return amount === 0 ? "FREE" : `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`;
}
