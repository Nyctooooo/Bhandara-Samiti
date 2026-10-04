#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import XLSX from "xlsx";
import { createGeocodingProvider } from "../src/lib/geocoding.ts";
import {
  buildGeocodingQuery,
  assessFixedVenueGeocode,
  choosePrimarySheet,
  classifyLocation,
  isApprovedAtalServingWindow,
  loadLocalEnv,
  parseServingWindow,
  sanitizeErrorForLog,
} from "../src/lib/dataset-import-audit.ts";

const BHS_CONTRIBUTOR_CODE = "BHS-0C0FB7DE445B";

async function resolveVerifiedContributor(client) {
  const result = await client.query(
    "select id from public.contributors where code = $1 and status = 'verified'",
    [BHS_CONTRIBUTOR_CODE],
  );
  if (result.rows.length !== 1) throw new Error("Exactly one verified Bhandara Samiti contributor is required.");
  return result.rows[0].id;
}

function normalizeKey(key) {
  return String(key ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function normalizeText(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function titleCase(value) {
  return normalizeText(value)
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function normalizeMatch(value) {
  return normalizeText(value)
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function parseWeekdays(raw) {
  const value = normalizeText(raw).toLowerCase();
  if (!value) return [];
  if (/\bexcept\b|\bnot confirmed\b|\bannual\b|\bseasonal\b/i.test(value)) return [];
  const normalized = value.replace(/every\s+/g, "").replace(/each\s+/g, "").replace(/all\s+days?/g, "daily");
  if (/\bdaily\b|\beveryday\b|\ball seven days\b/i.test(normalized)) {
    return [0, 1, 2, 3, 4, 5, 6];
  }

  const map = {
    sun: 0, sunday: 0,
    mon: 1, monday: 1,
    tue: 2, tuesday: 2,
    wed: 3, wednesday: 3,
    thu: 4, thursday: 4,
    fri: 5, friday: 5,
    sat: 6, saturday: 6,
  };

  const tokens = normalized
    .split(/[,&/|]+|\s+and\s+|\s+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const weekdays = [];
  for (const token of tokens) {
    const key = normalizeKey(token);
    if (key in map) {
      const numeric = map[key];
      if (!weekdays.includes(numeric)) weekdays.push(numeric);
    }
  }

  return weekdays.sort((a, b) => a - b);
}

export function inferCategory(input = {}) {
  const title = normalizeText(input.title ?? "");
  const organizer = normalizeText(input.organizer ?? "");
  const haystack = `${title} ${organizer}`.toLowerCase();

  if (/\b(?:gurdwara|gurudwara|langar)\b/i.test(haystack)) return "langar";
  if (/\bbhandara\b/i.test(haystack)) return "bhandara";
  if (/\b(?:atal canteen|community meal|meal programme|jan rasoi|annadanam|love feast|food drives?)\b/i.test(haystack)) return "community-meal";
  return "ambiguous_category";
}

function parseTime(value) {
  const text = normalizeText(value).replace(/\s+/g, " ");
  if (!text) return null;
  const match = text.match(/^(\d{1,2})(?::?(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  const period = match[3]?.toLowerCase();
  if (period && (hour < 1 || hour > 12)) return null;
  if (period === "pm" && hour < 12) hour += 12;
  if (period === "am" && hour === 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function parseDate(value) {
  const text = normalizeText(value);
  if (!text) return null;
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!iso) return null;
  const year = Number(iso[1]);
  const month = Number(iso[2]);
  const day = Number(iso[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return text;
}

function duplicateKey({ title, address, city }) {
  const normalizedCity = normalizeMatch(city).replace(/^new delhi$/, "delhi");
  return [normalizeMatch(title), normalizeMatch(address), normalizedCity].join("|");
}

function sourceDateTime(date, time) {
  return date && time ? `${date}T${time}:00+05:30` : null;
}

function validateCandidate(candidate) {
  const limits = { title: 120, description: 4000, organizer: 160, venue: 160, address: 300,
    locality: 100, city: 100, state: 100, food: 500, access_info: 1000 };
  const missing = [];
  for (const [field, max] of Object.entries(limits)) {
    const value = candidate[field];
    if (!value || value !== value.trim() || value.length > max) missing.push(field);
  }
  if (candidate.postal_code !== null && !/^[0-9]{6}$/.test(candidate.postal_code)) missing.push("postal_code");
  if (![candidate.latitude, candidate.longitude].every(Number.isFinite)
      || candidate.latitude < -90 || candidate.latitude > 90
      || candidate.longitude < -180 || candidate.longitude > 180) missing.push("coordinates");
  if (candidate.campus !== "other") missing.push("campus");
  if (!["community-meal", "langar", "bhandara"].includes(candidate.category)) missing.push("category");
  if (candidate.recurring) {
    if (!Array.isArray(candidate.weekdays) || candidate.weekdays.length > 7 || candidate.weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) missing.push("weekdays");
    const validTime = (value) => value === null || /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value);
    if (Boolean(candidate.serving_start_time) !== Boolean(candidate.serving_end_time)
        || !validTime(candidate.serving_start_time) || !validTime(candidate.serving_end_time)) missing.push("serving_time");
    if (candidate.starts_at || candidate.ends_at) missing.push("event_timestamps");
    if (Boolean(candidate.serving_start_time_2) !== Boolean(candidate.serving_end_time_2)
        || !validTime(candidate.serving_start_time_2) || !validTime(candidate.serving_end_time_2)
        || (candidate.serving_start_time_2 && !candidate.serving_start_time)) missing.push("second_serving_window");
    if (candidate.recurrence_starts_on && candidate.recurrence_ends_on && candidate.recurrence_ends_on < candidate.recurrence_starts_on) missing.push("recurrence_range");
  } else {
    const start = Date.parse(candidate.starts_at || "");
    const end = Date.parse(candidate.ends_at || "");
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > 7 * 86400000) missing.push("event_timestamps");
    if (candidate.serving_start_time || candidate.serving_end_time || candidate.serving_start_time_2 || candidate.serving_end_time_2 || candidate.recurrence_starts_on || candidate.recurrence_ends_on) missing.push("one_time_schedule");
  }
  return missing;
}

function scheduleSignature(record) {
  const timestamp = (value) => {
    if (!value) return "";
    const parsed = value instanceof Date ? value : new Date(value);
    return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
  };
  if (record.recurring) {
    return `recurring:${record.weekdays.join(",")}:${record.serving_start_time ?? ""}:${record.serving_end_time ?? ""}:${record.recurrence_starts_on ?? ""}:${record.recurrence_ends_on ?? ""}`;
  }
  return `one-time:${timestamp(record.starts_at)}:${timestamp(record.ends_at)}`;
}

function distanceKm(left, right) {
  const latitude = (left.latitude + right.latitude) / 2;
  return Math.hypot(
    (left.latitude - right.latitude) * 111.32,
    (left.longitude - right.longitude) * 111.32 * Math.cos(latitude * Math.PI / 180),
  );
}

function hasSafeCoordinates(result) {
  return Boolean(result
    && Number.isFinite(result.latitude)
    && result.latitude >= -90 && result.latitude <= 90
    && Number.isFinite(result.longitude)
    && result.longitude >= -180 && result.longitude <= 180);
}

function compareLocation(left, right) {
  if (![left.latitude, left.longitude, right.latitude, right.longitude].every(Number.isFinite)) return true;
  return distanceKm(left, right) <= 0.25;
}

function guessServingWindow(raw) {
  const parsed = parseServingWindow(raw);
  return {
    normalized: parsed.windows.length ? parsed.windows.map((window) => window.text) : null,
    windows: parsed.windows,
    ambiguous: parsed.ambiguous,
    multipleWindows: parsed.multipleWindows,
    reason: parsed.reason,
  };
}

function makeGeocoder() {
  // Geoapify supports intersecting country and rectangle filters; bias alone is insufficient.
  const provider = createGeocodingProvider(process.env, { geoapifyFilter: "rect:76.80,28.35,77.45,28.90|countrycode:in" });
  if (!provider) return null;
  return (address) => searchGeocodeWithRetry(provider, address);
}

export async function searchGeocodeWithRetry(provider, address, { maxAttempts = 3, timeoutMs = 8000, delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return { matches: await provider.search(address, AbortSignal.timeout(timeoutMs)), attempts: attempt };
    } catch (error) {
      const transient = error?.name === "TimeoutError" || error?.name === "AbortError" || error?.transient === true;
      if (!transient || attempt === maxAttempts) {
        const safe = new Error(transient ? "Geocoding request timed out or remained unavailable after bounded retries." : "Geocoding request failed.");
        safe.name = error?.name === "TimeoutError" || error?.name === "AbortError" ? "TimeoutError" : "GeocodingError";
        safe.attempts = attempt;
        throw safe;
      }
      await delay(250 * attempt);
    }
  }
}

async function loadExistingRecords() {
  if (!process.env.DATABASE_URL) return { checked: false, rows: [] };
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    await client.query("BEGIN READ ONLY");
    const result = await client.query(`
      select title, address, city, latitude, longitude, recurring, weekdays,
             starts_at, ends_at, serving_start_time::text, serving_end_time::text,
             recurrence_starts_on::text, recurrence_ends_on::text
      from public.bhandaras
    `);
    await client.query("COMMIT");
    return { checked: true, rows: result.rows };
  } catch {
    try { await client.query("ROLLBACK"); } catch {}
    return { checked: false, rows: [] };
  } finally {
    await client.end().catch(() => {});
  }
}

function servingTimeIsUnverified(raw) {
  const text = normalizeText(raw);
  return !text || /not published|not verified|unverified|not confirmed|not specified|unknown|onwards|volunteer window|\bevening\b|\bdaytime\b|\btbd\b|\bvaries\b|\bdepends\b/i.test(text);
}

const INSERT_COLUMNS = [
  "contributor_id", "title", "description", "organizer", "venue", "address", "locality",
  "city", "state", "postal_code", "latitude", "longitude", "campus", "category",
  "starts_at", "ends_at", "recurring", "weekdays", "food", "access_info",
  "serving_start_time", "serving_end_time", "recurrence_starts_on", "recurrence_ends_on",
  "serving_start_time_2", "serving_end_time_2", "status",
];

export async function applyCandidates(client, candidates) {
  await client.query("BEGIN ISOLATION LEVEL SERIALIZABLE");
  try {
    await client.query("select pg_advisory_xact_lock(hashtext('bhandara-dataset-import'))");
    const contributorId = await resolveVerifiedContributor(client);
    // This query must succeed inside the same write transaction; never import blind.
    const existing = await client.query("select title,address,city from public.bhandaras");
    const seen = new Set(existing.rows.map(duplicateKey));
    const imported = {};
    const skipped = [];
    for (const candidate of candidates) {
      const invalid = validateCandidate(candidate);
      if (invalid.length) throw new Error(`Candidate ${candidate.record_id || candidate.row} failed schema validation: ${invalid.join(', ')}`);
      const key = duplicateKey(candidate);
      if (seen.has(key)) {
        skipped.push({ row: candidate.row, record_id: candidate.record_id });
        continue;
      }
      const values = INSERT_COLUMNS.map((column) => column === "contributor_id" ? contributorId : column === "status" ? "pending" : candidate[column]);
      const placeholders = INSERT_COLUMNS.map((_, index) => `$${index + 1}`).join(",");
      const inserted = await client.query(
        `insert into public.bhandaras (${INSERT_COLUMNS.join(',')}) values (${placeholders}) returning id`,
        values,
      );
      if (inserted.rows.length !== 1 || !inserted.rows[0].id) throw new Error("Listing insert did not return one UUID.");
      imported[candidate.record_id ? `${candidate.record_id} (row ${candidate.row})` : `row-${candidate.row}`] = inserted.rows[0].id;
      seen.add(key);
    }
    await client.query("COMMIT");
    return { imported, skipped };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }
}

function buildSafeDiagnostic(error, stage, workbookPath, sheetName) {
  return {
    status: "failed",
    stage,
    error_type: error?.name ?? "Error",
    message: sanitizeErrorForLog(error?.message ?? String(error ?? "Unknown error")).slice(0, 1200),
    workbook: workbookPath ? path.basename(workbookPath) : undefined,
    sheet: sheetName || undefined,
  };
}

function parseArgs(rawArgs) {
  return Object.fromEntries(
    rawArgs.map((arg) => {
      const eq = arg.indexOf("=");
      if (eq >= 0) return [arg.slice(0, eq).replace(/^--/, ""), arg.slice(eq + 1)];
      return [arg.replace(/^--/, ""), "true"];
    }),
  );
}

function makeReport(workbookName, primarySheetName, rows, workbook) {
  return {
    dry_run: true,
    workbook_filename: workbookName,
    processed_sheet: primarySheetName,
    sheets_discovered: workbook.SheetNames ?? [],
    total_rows: rows.length,
    category_counts: { "community-meal": 0, langar: 0, bhandara: 0, "other/manual-review": 0, ambiguous_category: 0 },
    valid: 0,
    invalid: 0,
    duplicates: 0,
    missing_location: 0,
    location_geocodable: 0,
    location_ambiguous: 0,
    location_mobile_or_changing: 0,
    location_insufficient: 0,
    geocoding_attempted: 0,
    geocoding_succeeded: 0,
    safely_geocoded: 0,
    geocoding_failed: 0,
    geocoding_manual_review: 0,
    geocoding_timeout_failures: 0,
    geocoding_diagnostics: [],
    schedule_valid: 0,
    schedule_ambiguous: 0,
    schedule_issues: 0,
    multiple_serving_window_rows: 0,
    recurrence_manual_review: 0,
    manual_review: 0,
    ready_to_import: 0,
    structurally_ready_for_future_import: 0,
    excluded_bad_geocode: 0,
    excluded_mobile_location: 0,
    excluded_ambiguous_schedule: 0,
    missing_postal_code: 0,
    serving_time_unverified: 0,
    weekdays_unverified: 0,
    missing_venue: 0,
    ambiguous_category: 0,
    ambiguous_recurrence: 0,
    other_required_field_failures: 0,
    importable: 0,
    atal_rows_retained: 0,
    actual_imported: 0,
    existing_database_checked: false,
    existing_database_duplicates: 0,
    workbook_duplicates: 0,
    skipped_existing: 0,
    import_errors: [],
    imported_ids: {},
    ready_to_import_rows: [],
    rejected: [],
    manual_review_reason_breakdown: {},
  };
}

function extractSourcePostalCode(row) {
  const candidates = [
    row.postal_code,
    row.postcode,
    row.pincode,
    row["postal_code"],
    row["pincode"],
    row["pin code"],
    row["postcode"],
    row["postal code"],
  ];

  for (const candidate of candidates) {
    const normalized = normalizeText(candidate).replace(/[^0-9]/g, "");
    if (/^[0-9]{6}$/.test(normalized)) return normalized;
  }
  const addressPin = normalizeText(row.location_address || row.address || row.full_address)
    .match(/(?:^|\D)([1-9][0-9]{5})(?![0-9])/);
  if (addressPin) return addressPin[1];
  return null;
}

export function requireApplyDatabaseUrl(cwd) {
  loadLocalEnv(cwd);
  if (!process.env.DATABASE_URL) {
    throw Object.assign(new Error("--apply requires DATABASE_URL."), {
      stage: "argument_validation",
      error_type: "ApplyRequiresDatabaseUrl",
    });
  }
  return process.env.DATABASE_URL;
}

function extractVenueName({ title, venue, address }) {
  const explicit = normalizeText(venue);
  if (explicit) return explicit;
  if (!address) return "";
  if (/^iskcon\b/i.test(title))
    return title.replace(/\s+(?:(?:Saturday-Sunday|Sunday)\s+Love Feast|Annadanam)\b.*$/i, "");
  if (/\b(?:gurdwara|gurudwara|mandir|temple|canteen|jan rasoi|centre|center)\b/i.test(title))
    return title.replace(/\s+(?:langar|bhandara)\b.*$/i, "");
  return "";
}

export async function main(argv = process.argv.slice(2), options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const args = parseArgs(argv);
  const useApply = args.apply === "true" || args.apply === "1";

  if (useApply) requireApplyDatabaseUrl(cwd);
  else loadLocalEnv(cwd);

  const defaultWorkbook = process.env.DATASET_FILE ?? "delhi_recurring_meals.xlsx";
  const workbookPath = path.resolve(cwd, args.file ?? args.input ?? defaultWorkbook);
  const reportPath = path.resolve(cwd, args.report ?? "import-report.json");

  if (!fs.existsSync(workbookPath)) {
    throw Object.assign(new Error(`Workbook not found: ${workbookPath}`), {
      stage: "workbook_lookup",
      error_type: "WorkbookNotFound",
    });
  }

  let workbook;
  let primarySheetName;
  let rows;
  try {
    workbook = XLSX.readFile(workbookPath);
    primarySheetName = choosePrimarySheet(workbook.SheetNames ?? []);
    const sheet = workbook.Sheets[primarySheetName];
    if (!sheet) throw new Error(`Sheet '${primarySheetName}' was not found in the workbook.`);
    rows = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: false });
  } catch (error) {
    throw Object.assign(error, {
      stage: "workbook_read",
      error_type: error.name ?? "WorkbookReadError",
    });
  }

  const report = makeReport(path.basename(workbookPath), primarySheetName, rows, workbook);
  report.dry_run = !useApply;

  const geocode = options.geocode ?? makeGeocoder();
  const geocodeCache = new Map();
  const bookRows = new Map();
  console.error("[import] Checking existing database records...");
  const existing = options.existingRecords ?? await loadExistingRecords();
  console.error("[import] Database check complete.");
  report.existing_database_checked = existing.checked;

  const reject = (rowNumber, name, status, reasonCodes, humanReasons, sourceValues = {}) => {
    report.rejected.push({
      row: rowNumber,
      source_row_reference: `${primarySheetName}!${rowNumber}`,
      source_name: name || "unknown",
      status,
      reason_codes: Array.isArray(reasonCodes) ? reasonCodes : [reasonCodes],
      reasons: Array.isArray(humanReasons) ? humanReasons : [humanReasons],
      source_values: sourceValues,
    });
    for (const reason of Array.isArray(reasonCodes) ? reasonCodes : [reasonCodes]) {
      report.manual_review_reason_breakdown[reason] = Number(report.manual_review_reason_breakdown[reason] ?? 0) + 1;
    }
  };

  for (const [index, rawRow] of rows.entries()) {
    if ((index + 1) % 10 === 0 || index === rows.length - 1)
      console.error(`[import] Processing ${index + 1}/${rows.length}`);
    const row = Object.fromEntries(
      Object.entries(rawRow).map(([key, value]) => [normalizeKey(key), normalizeText(value)]),
    );

    const rowNumber = index + 2;
    let title = titleCase(row["meal_bhandara_name"] || row.name || row.bhandara_name || row.title || row["meal_name"] || row["meal / bhandara name"] || row["record_id"]);
    const organizer = normalizeText(row.organiser || row.organizer || row["organiser"] || row["organizer"] || row["organizer_name"] || row["source_organizer"]);
    const address = normalizeText(row.address || row["location_address"] || row["full_address"] || row["location / address"] || row.venue_address);
    const locality = titleCase(row.area || row.locality || row.neighborhood || row["area_"] || row["area / constituency"]);
    const sourceCity = titleCase(row.city || row.district || row["city_"]);
    const state = titleCase(row.state || row["state_"] || row["state"]);
    const recurrence = normalizeText(row.recurrence || row.recurring || row.schedule || row.frequency || row["meal_serving_window_ist"] || row["meal serving window (ist)"] || row["recurrence"] || row["serving pattern"]);
    const servingWindowSource = normalizeText(row["meal_serving_window_ist"] || row["meal serving window (ist)"] || row.serving_time || row.time || row["serving_window"] || row["recurrence"] || row.schedule || row.recurrence) || recurrence;
    const evidenceType = normalizeText(row["evidence_type"] || row.evidence || row["source_type"]);
    const menu = normalizeText(row["basic_menu"] || row.menu || row.food || row["meal_menu"] || row["basic menu"]);
    const priceText = normalizeText(row["price_inr"] || row.price || row["price (inr)"] || row["price"]);
    const sourceLocator = normalizeText(row["source_locator"] || row["source locator"] || row["locator"] || row["source_url"] || row["source urls"]);
    const sourceUrls = normalizeText(row.source_urls || row.source_url);
    const evidenceFreshness = normalizeText(row.evidence_date_freshness);
    const limitations = normalizeText(row.unverified_fields_limitations);
    const webCheckedOn = normalizeText(row.web_checked_on);
    const recordId = normalizeText(row["record_id"] || row.id || row["record id"] || row["meal_id"]).trim();
    if (recordId === "ATAL054") title = "Atal Canteen - Sadh Nagar, Palam";
    const venue = extractVenueName({ title, venue: row.venue || row.venue_name || row.source_venue, address });
    const category = inferCategory({ title, organizer });
    report.category_counts[category] = Number(report.category_counts[category] ?? 0) + 1;

    const city = sourceCity || "Delhi";
    const normalizedState = state || "Delhi";
    const reasons = [];
    const reasonCodes = [];
    const rowValues = {
      record_id: recordId,
      title,
      address,
      locality,
      city,
      state: normalizedState,
      category,
      recurrence,
      serving_window: servingWindowSource,
      menu,
      price: priceText,
      evidence_type: evidenceType,
      evidence_date_freshness: evidenceFreshness,
      unverified_fields_limitations: limitations,
      source_urls: sourceUrls,
      source_locator: sourceLocator,
      web_checked_on: webCheckedOn,
      organizer,
      venue,
    };

    if (!title) {
      reasons.push("missing source name");
      reasonCodes.push("missing_name");
    }
    if (!address) {
      reasons.push("missing or incomplete address");
      reasonCodes.push("missing_address");
    }
    if (category === "ambiguous_category") {
      report.ambiguous_category += 1;
      reasons.push("category is not supported by the workbook evidence");
      reasonCodes.push("ambiguous_category");
    }
    if (!evidenceType || (!sourceUrls && !sourceLocator)) {
      reasons.push("source evidence for the recurring meal programme is insufficient");
      reasonCodes.push("insufficient_programme_evidence");
    }

    const location = classifyLocation({ address, locality, city, state, title });
    if (location.category === "GEOCODABLE_FIXED") report.location_geocodable += 1;
    if (location.category === "AMBIGUOUS_FIXED") {
      report.location_ambiguous += 1;
      reasons.push("location requires a human check because the source precision is not strong enough for a clean geocode");
      reasonCodes.push("location_requires_manual_review");
    }
    if (location.category === "MOBILE_OR_CHANGING") {
      report.location_mobile_or_changing += 1;
      reasons.push("mobile or changing distribution site - manual review");
      reasonCodes.push("mobile_or_changing_site");
    }
    if (location.category === "INSUFFICIENT") {
      report.location_insufficient += 1;
      report.missing_location += 1;
      reasons.push("location missing or insufficiently specific for geocoding");
      reasonCodes.push("insufficient_location");
    }

    const geocodeQuery = location.geocodingQuery || buildGeocodingQuery(address, locality, city, state);
    const geocodeKey = normalizeMatch(geocodeQuery);
    let geocodeResult = null;
    if (location.category === "GEOCODABLE_FIXED" && geocodeKey) {
      report.geocoding_attempted += 1;
      let cached = geocodeCache.get(geocodeKey);
      if (cached === undefined) {
        try {
          if (!geocode) throw new Error("Geocoding provider is not configured.");
          console.error(`[import] Geocoding ${index + 1}/${rows.length}...`);
          const response = await geocode(geocodeQuery);
          cached = { matches: Array.isArray(response) ? response : Array.isArray(response?.matches) ? response.matches : response ? [response] : [],
            attempts: response?.attempts ?? 1, error: null };
          console.error(`[import] Geocode ${index + 1}/${rows.length}: ${cached.matches.some(hasSafeCoordinates) ? "returned candidates" : "no match"}.`);
        } catch (error) {
          console.error(`[import] Geocode ${index + 1}/${rows.length}: ${error?.name === "TimeoutError" || error?.name === "AbortError" ? "timed out" : "failed"}.`);
          cached = { matches: [], attempts: error?.attempts ?? 1, timeout: error?.name === "TimeoutError" || error?.name === "AbortError",
            error: sanitizeErrorForLog(error?.message ?? "Geocoding request failed.") };
        }
        geocodeCache.set(geocodeKey, cached);
      }
      const assessments = cached.matches.map((match) => ({ match, reason: assessFixedVenueGeocode(match, { venue, address, locality }) }));
      for (const { match, reason } of assessments) {
        report.geocoding_diagnostics.push({ record_id: recordId, query: geocodeQuery,
          returned_formatted_address: match.formattedAddress ?? null, result_type: match.resultType ?? null,
          confidence: match.confidence ?? null, confidence_city_level: match.confidenceCityLevel ?? null,
          confidence_street_level: match.confidenceStreetLevel ?? null, confidence_building_level: match.confidenceBuildingLevel ?? null,
          match_type: match.matchType ?? null, returned_locality: match.locality ?? null,
          returned_city: match.city ?? null, returned_district: match.district ?? null,
          returned_state: match.state ?? null, returned_country: match.country ?? null, country_code: match.countryCode ?? null,
          latitude: match.latitude ?? null, longitude: match.longitude ?? null,
          accepted: reason === "accepted", rejection_reason: reason === "accepted" ? null : reason,
          attempt_count: cached.attempts });
      }
      geocodeResult = assessments.find(({ reason }) => reason === "accepted")?.match ?? null;
      if (!assessments.length) report.geocoding_diagnostics.push({ record_id: recordId, query: geocodeQuery,
        returned_formatted_address: null, result_type: null, confidence: null, match_type: null,
        returned_locality: null, returned_city: null, returned_state: null, returned_country: null,
        latitude: null, longitude: null, accepted: false,
        rejection_reason: cached.error ? "geocoding_error" : "no_match", attempt_count: cached.attempts });
      if (cached.error) {
        report.geocoding_failed += 1;
        report.geocoding_manual_review += 1;
        if (cached.timeout) report.geocoding_timeout_failures += 1;
        reasonCodes.push("geocoding_error");
        reasons.push(cached.error);
      } else {
        if (cached.matches.some(hasSafeCoordinates)) report.geocoding_succeeded += 1;
        else report.geocoding_failed += 1;
        if (geocodeResult) report.safely_geocoded += 1;
        else {
          report.geocoding_manual_review += 1;
          const outside = assessments.some(({ reason }) => reason === "outside_delhi");
          reasonCodes.push(outside ? "geocode_outside_delhi" : "excluded_bad_geocode");
          reasons.push(outside ? "Geoapify did not confirm a Delhi, India venue." : "Geoapify did not confirm the exact venue or address; a generic map pin is unsafe.");
        }
      }
    }

    const hasSafeFixedCoordinate = location.category === "GEOCODABLE_FIXED" && hasSafeCoordinates(geocodeResult);
    if (state && !/\bdelhi\b/i.test(state)) {
      reasonCodes.push("outside_delhi_dataset");
      reasons.push("source state does not match this Delhi workbook");
    }
    if (!hasSafeFixedCoordinate && location.category === "MOBILE_OR_CHANGING") {
      report.excluded_mobile_location += 1;
    }
    if (!hasSafeFixedCoordinate && location.category !== "MOBILE_OR_CHANGING" &&
        !reasonCodes.includes("geocoding_error") && !reasonCodes.includes("geocode_outside_delhi")) {
      report.excluded_bad_geocode += 1;
    }

    const schedule = guessServingWindow(servingWindowSource);
    const approvedAtalSchedule = isApprovedAtalServingWindow(title, schedule.windows);
    const timeUnverified = servingTimeIsUnverified(servingWindowSource);
    if (schedule.multipleWindows && !timeUnverified) {
      report.multiple_serving_window_rows += 1;
      if (schedule.windows.length !== 2) {
        reasonCodes.push("ambiguous_serving_time");
        reasons.push("more than two serving windows cannot be stored without losing schedule detail");
      }
    }
    if (schedule.ambiguous && !timeUnverified) {
      report.schedule_ambiguous += 1;
      report.excluded_ambiguous_schedule += 1;
      reasonCodes.push("ambiguous_serving_time");
      reasons.push(schedule.reason || "unsupported serving window format");
    } else if (!timeUnverified) {
      report.schedule_valid += 1;
    }
    const windows = timeUnverified ? [] : schedule.windows.map(({ start, end }) => ({ start: parseTime(start), end: parseTime(end) }));
    if (windows.some((window) => !window.start || !window.end || window.start === window.end)) {
      reasonCodes.push("ambiguous_serving_time");
      reasons.push("serving start/end could not be parsed into a precise time window");
    }

    const weekdays = parseWeekdays(recurrence);
    const recurringExplicit = /daily|weekly|every|regular|routine|daily meal|recurring/i.test(recurrence) || weekdays.length > 0;
    if (recurringExplicit && timeUnverified) report.serving_time_unverified += 1;
    if (recurringExplicit && weekdays.length === 0 && !/one[- ]?time|single|once/i.test(recurrence)) {
      report.weekdays_unverified += 1;
    }
    if (/\b(?:annual|seasonal|navratras?)\b/i.test(recurrence)
        || /confirm whether .*year.round/i.test(limitations)) {
      report.ambiguous_recurrence += 1;
      reasonCodes.push("unsupported_recurrence");
      reasons.push("seasonal or unconfirmed year-round recurrence cannot be represented without inventing active dates");
    }
    const eventDate = parseDate(row.event_date || row.event_on || row.date);
    for (const dateField of ["recurrence_starts_on", "recurrence_ends_on"]) {
      if (row[dateField] && !parseDate(row[dateField])) {
        reasonCodes.push("invalid_recurrence_date");
        reasons.push(`${dateField} is not an exact ISO calendar date`);
      }
    }
    const oneTimeStart = recurringExplicit ? null : normalizeText(row.starts_at) || sourceDateTime(eventDate, windows[0]?.start);
    const oneTimeEnd = recurringExplicit ? null : normalizeText(row.ends_at) || sourceDateTime(eventDate, windows[0]?.end);
    if (!recurringExplicit && (!oneTimeStart || !oneTimeEnd || windows.length !== 1)) {
      reasonCodes.push("missing_one_time_event_datetime");
      reasons.push("one-time event needs source-supported date and precise start/end times");
    }

    if (!venue) {
      report.missing_venue += 1;
      reasonCodes.push("missing_venue");
      reasons.push("A defensible source-supported venue cannot be derived from the workbook row.");
    }

    const postalCode = extractSourcePostalCode(row) || (hasSafeFixedCoordinate && geocodeResult?.postcode && /^[0-9]{6}$/.test(String(geocodeResult.postcode).replace(/[^0-9]/g, "")) ? String(geocodeResult.postcode).replace(/[^0-9]/g, "") : null);
    if (!postalCode) {
      report.missing_postal_code += 1;
    }

    const baseKey = duplicateKey({ title, address, city });
    const existingDuplicate = title && address && city && existing.rows.some((existingRow) => duplicateKey(existingRow) === baseKey);
    if (existingDuplicate) {
      report.existing_database_duplicates += 1;
      report.skipped_existing += 1;
      reasonCodes.push("existing_database_duplicate");
      reasons.push("This listing matches an existing database row by title + address + city.");
    }

    if (title && address && city && bookRows.has(baseKey)) {
      report.workbook_duplicates += 1;
      report.duplicates += 1;
      reasonCodes.push("workbook_duplicate");
      reasons.push("This row matches a prior workbook record by normalized title and address.");
    }
    if (title && address && city) bookRows.set(baseKey, rowNumber);

    const accessInfo = normalizeText(row.eligibility_access || row.access_info || row.access);
    const description = [
      `Workbook record: ${recordId || `${primarySheetName}!${rowNumber}`}`,
      `Serving: ${servingWindowSource}`,
      `Recurrence: ${recurrence}`,
      priceText && `Price (INR): ${priceText}`,
      evidenceType && `Evidence type: ${evidenceType}`,
      evidenceFreshness && `Evidence date/freshness: ${evidenceFreshness}`,
      limitations && `Unverified fields/limitations: ${limitations}`,
      sourceLocator && `Source locator: ${sourceLocator}`,
      webCheckedOn && `Web checked on: ${webCheckedOn}`,
      sourceUrls && `Source URLs: ${sourceUrls}`,
    ].filter(Boolean).join("\n");
    const prepared = {
      row: rowNumber,
      record_id: recordId,
      title, organizer, venue, address,
      locality, city, state: normalizedState, postal_code: postalCode,
      latitude: geocodeResult?.latitude, longitude: geocodeResult?.longitude,
      campus: "other", category, description, food: menu, access_info: accessInfo,
      recurring: recurringExplicit, weekdays: recurringExplicit ? weekdays : [],
      starts_at: oneTimeStart, ends_at: oneTimeEnd,
      serving_start_time: recurringExplicit ? windows[0]?.start ?? null : null,
      serving_end_time: recurringExplicit ? windows[0]?.end ?? null : null,
      serving_start_time_2: recurringExplicit ? windows[1]?.start ?? null : null,
      serving_end_time_2: recurringExplicit ? windows[1]?.end ?? null : null,
      recurrence_starts_on: recurringExplicit ? parseDate(row.recurrence_starts_on) : null,
      recurrence_ends_on: recurringExplicit ? parseDate(row.recurrence_ends_on) : null,
      evidence_type: evidenceType, evidence_date_freshness: evidenceFreshness,
      unverified_fields_limitations: limitations, source_urls: sourceUrls,
      source_locator: sourceLocator, web_checked_on: webCheckedOn,
      provider: geocodeResult?.provider,
    };
    const missing = validateCandidate(prepared);
    if (missing.length) {
      report.other_required_field_failures += 1;
      reasonCodes.push("required_schema_fields");
      reasons.push(`Current bhandaras schema requires valid: ${missing.join(", ")}`);
    }

    if (!hasSafeFixedCoordinate || reasonCodes.length > 0) {
      report.invalid += 1;
      reject(rowNumber, title, "MANUAL_REVIEW", Array.from(new Set(reasonCodes)), Array.from(new Set(reasons)), rowValues);
      continue;
    }

    report.valid += 1;
    report.ready_to_import += 1;
    report.importable += 1;
    report.ready_to_import_rows.push(prepared);
    if (category === "community-meal" && approvedAtalSchedule) report.atal_rows_retained += 1;
  }

  report.invalid = report.rejected.length;
  report.manual_review = report.rejected.length;
  if (useApply) {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    try {
      await client.connect();
      const result = await applyCandidates(client, report.ready_to_import_rows);
      report.imported_ids = result.imported;
      report.actual_imported = Object.keys(result.imported).length;
      report.skipped_existing += result.skipped.length;
      report.existing_database_duplicates += result.skipped.length;
    } finally {
      await client.end().catch(() => {});
    }
  }
  console.error("[import] Writing report...");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  return report;
}

const isDirectExecution = typeof process.argv[1] === "string" && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectExecution) {
  main().then((report) => {
    console.log(JSON.stringify({
      dry_run: report.dry_run,
      total_rows: report.total_rows,
      ready_to_import: report.ready_to_import,
      manual_review: report.manual_review,
      actual_imported: report.actual_imported,
      report_path: path.resolve(process.cwd(), "import-report.json"),
    }, null, 2));
  }).catch((error) => {
    const fatal = buildSafeDiagnostic(error, error?.stage ?? "import_runtime", process.argv[1] ? path.resolve(process.argv[1]) : undefined, null);
    console.error(JSON.stringify(fatal, null, 2));
    process.exitCode = 1;
  });
}
