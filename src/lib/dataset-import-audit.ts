import fs from "node:fs";
import path from "node:path";

export function sanitizeErrorForLog(value: unknown) {
  const source = String(value ?? "Unknown error");
  return source
    .replace(/(GEOAPIFY_API_KEY|DATABASE_URL|SUPABASE_SERVICE_ROLE_KEY|NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)\s*[:=]\s*[^\s&,;]+/gi, "$1=[REDACTED]")
    .replace(/(Authorization\s*:\s*Bearer\s+)[^\s,;]+/gi, "$1[REDACTED]")
    .replace(/(apiKey\s*[:=]\s*)[^\s&,;]+/gi, "$1[REDACTED]")
    .replace(/(service-role\s*[:=]\s*)[^\s&,;]+/gi, "$1[REDACTED]")
    .replace(/(token\s*[:=]\s*)[^\s&,;]+/gi, "$1[REDACTED]");
}

export function normalizeText(value: unknown) {
  return String(value ?? "").trim();
}

export function choosePrimarySheet(sheetNames: unknown[]) {
  const names = Array.isArray(sheetNames) ? sheetNames : [];
  if (!names.length) {
    throw new Error("Workbook has no readable worksheets.");
  }
  const normalizedList = names.map((name) => String(name ?? "").trim());
  const exactMeals = normalizedList.find((name) => name.toLowerCase() === "meals");
  if (exactMeals) return exactMeals;
  const fuzzyMeals = normalizedList.find((name) => /meal|langar|bhandara/i.test(name));
  if (fuzzyMeals) return fuzzyMeals;
  throw new Error("Required primary sheet 'Meals' was not found in the workbook.");
}

export function buildGeocodingQuery(address?: string, locality?: string, city?: string, state?: string) {
  const parts = [normalizeText(address), normalizeText(locality), normalizeText(city), normalizeText(state)]
    .filter(Boolean)
    .map((segment) => segment.replace(/\s+/g, " ").trim())
    .filter((segment, index, list) => segment && list.indexOf(segment) === index);

  if (!parts.length) return "Delhi, India";

  const query = [...parts].join(", ");
  return /delhi|new delhi|nct|india/i.test(query) ? query : `${query}, Delhi, India`;
}

export function classifyLocation(input: { address?: string; locality?: string; city?: string; state?: string; title?: string }) {
  const address = normalizeText(input.address);
  const locality = normalizeText(input.locality);
  const city = normalizeText(input.city);
  const state = normalizeText(input.state);
  const title = normalizeText(input.title);
  const combined = [address, locality, city, state, title].join(" ");

  if (!address && !locality && !city && !state) {
    return {
      category: "INSUFFICIENT",
      geocodingQuery: "",
      reason: "No meaningful location information was supplied in the source row.",
    } as const;
  }

  const mobilePatterns = /(mobile\s*(?:\/\s*planned\s*)?distribution|moving distribution|different areas|multiple locations|changing site|changing distribution|site not fixed|not fixed|various areas|across delhi|various delhi areas|collection points not confirmed)/i;
  if (mobilePatterns.test(combined)) {
    return {
      category: "MOBILE_OR_CHANGING",
      geocodingQuery: "",
      reason: "The source describes a mobile or changing distribution point, which is not suitable for a fixed geocoded listing.",
    } as const;
  }

  if (/exact (?:street address|current hospital\s*\/\s*gate) not (?:published|confirmed)|street address not supplied/i.test(address)) {
    return {
      category: "AMBIGUOUS_FIXED",
      geocodingQuery: "",
      reason: "The source does not identify a precise public serving point.",
    } as const;
  }

  const namedGurdwara = title.match(/\b(?:gurdwara|gurudwara)\s+(.+?)\s+langar\b/i)?.[1];
  if (namedGurdwara && !address.toLowerCase().includes(namedGurdwara.toLowerCase())) {
    return {
      category: "AMBIGUOUS_FIXED",
      geocodingQuery: "",
      reason: "The address does not identify the named gurdwara; an area geocode could point to the wrong place.",
    } as const;
  }

  const fixedAddress = address || locality;
  if (fixedAddress && fixedAddress.length >= 6) {
    return {
      category: "GEOCODABLE_FIXED",
      geocodingQuery: buildGeocodingQuery(address, locality, city, state),
      reason: "A sufficiently specific fixed address or locality is present for a conservative Delhi geocode.",
    } as const;
  }

  return {
    category: "AMBIGUOUS_FIXED",
    geocodingQuery: buildGeocodingQuery(address, locality, city, state),
    reason: "The source has a location hint but not enough precision to geocode confidently.",
  } as const;
}

export function parseServingWindow(rawValue: unknown) {
  const text = normalizeText(rawValue);
  if (!text) {
    return {
      windows: [] as Array<{ start: string; end: string; text: string }>,
      multipleWindows: false,
      ambiguous: true,
      reason: "missing serving window",
    } as const;
  }

  const ambiguousPatterns = [
    /not published/i,
    /not verified/i,
    /evening/i,
    /12:00 onwards/i,
    /onwards/i,
    /open-ended/i,
    /open ended/i,
    /starts not published/i,
    /daytime and evening/i,
    /tbd/i,
    /depends/i,
    /varies/i,
    /not confirmed/i,
  ];

  if (ambiguousPatterns.some((pattern) => pattern.test(text))) {
    return {
      windows: [],
      multipleWindows: false,
      ambiguous: true,
      reason: "ambiguous or open-ended serving description",
    } as const;
  }

  const timePatterns = [
    /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|to|–)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/gi,
    /(\d{1,2})(?::(\d{2}))?\s*(?:am|pm)?\s*(?:-|to|–)\s*(\d{1,2})(?::(\d{2}))?\s*(?:am|pm)?/gi,
  ];

  let matches: RegExpMatchArray[] = [];
  for (const pattern of timePatterns) {
    const found = Array.from(text.matchAll(pattern));
    if (found.length) {
      matches = found;
      break;
    }
  }

  const windows = matches
    .map((match) => {
      const start = match[0].split(/\s*(?:-|to|–)\s*/i)[0].trim();
      const end = match[0].split(/\s*(?:-|to|–)\s*/i)[1]?.trim();
      if (!start || !end) return null;
      return { start, end, text: `${start}-${end}` };
    })
    .filter(Boolean) as Array<{ start: string; end: string; text: string }>;

  if (windows.length >= 2) {
    return {
      windows,
      multipleWindows: true,
      ambiguous: false,
      reason: "multiple serving windows appear in the same source row",
    } as const;
  }

  if (windows.length === 1) {
    return {
      windows,
      multipleWindows: false,
      ambiguous: false,
      reason: "single deterministic serving window",
    } as const;
  }

  return {
    windows: [],
    multipleWindows: false,
    ambiguous: true,
    reason: "unsupported serving window format",
  } as const;
}

function servingClockMinutes(value: string) {
  const match = value.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  const period = match[3]?.toLowerCase();
  if (minute > 59 || (period && (hour < 1 || hour > 12)) || (!period && hour > 23)) return null;
  if (period === "pm" && hour < 12) hour += 12;
  if (period === "am" && hour === 12) hour = 0;
  return hour * 60 + minute;
}

export function isApprovedAtalServingWindow(
  title: unknown,
  windows: ReadonlyArray<{ start: string; end: string }>,
) {
  if (!/^atal\s+canteen\b/i.test(normalizeText(title)) || windows.length !== 2) return false;
  const normalized = windows.map(({ start, end }) => [servingClockMinutes(start), servingClockMinutes(end)]);
  return normalized[0][0] === 660 && normalized[0][1] === 840
    && normalized[1][0] === 1110 && normalized[1][1] === 1290;
}

export function loadLocalEnv(cwd = process.cwd()) {
  const candidates = [path.join(cwd, ".env.local"), path.join(cwd, ".env")];
  const loaded: string[] = [];

  for (const filePath of candidates) {
    if (!fs.existsSync(filePath)) continue;
    loaded.push(filePath);
    const contents = fs.readFileSync(filePath, "utf8");
    for (const rawLine of contents.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIndex = line.indexOf("=");
      if (eqIndex < 0) continue;
      const key = line.slice(0, eqIndex).trim();
      const value = line.slice(eqIndex + 1).trim();
      if (!key) continue;
      if (process.env[key] === undefined) {
        process.env[key] = value
          .replace(/^['"]|['"]$/g, "")
          .replace(/\\n/g, "\n");
      }
    }
  }

  return { loaded, hasGeoapify: Boolean(process.env.GEOCODING_PROVIDER || process.env.GEOAPIFY_API_KEY) };
}
