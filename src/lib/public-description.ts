const auditLabel = /(Workbook record:|Evidence type:|Evidence date\/freshness:|Unverified fields\/limitations:|Source locator:|Web checked on:|Source URLs:)/i;
const visitorLine = /^(Serving|Recurrence|Price \(INR\)):/i;

export function publicListingDescription(description: string) {
  if (!auditLabel.test(description)) return description;
  return description.split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => visitorLine.test(line) && !auditLabel.test(line))
    .join("\n");
}
