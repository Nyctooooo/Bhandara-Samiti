// Read-only catalogue audit: finds address and duplicate problems that make a
// listing unusable, so they can be fixed in the admin console.
//
//   node scripts/audit-addresses.mjs [--json out.json]
//
// Writes nothing to the database. Uses the public view for address quality and,
// when a service-role key is present, the base table for coordinates.
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "node:fs";

function loadEnv() {
  const env = { ...process.env };
  try {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      if (!line || line.trim().startsWith("#") || !line.includes("=")) continue;
      const i = line.indexOf("=");
      env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim();
    }
  } catch {
    /* environment may be provided directly */
  }
  return env;
}

const env = loadEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  console.error("Supabase URL and publishable key are required");
  process.exit(1);
}

const db = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

const normalise = (value) => (value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** A locality or district on its own is not something you can travel to. */
function addressIssue(row) {
  const address = (row.address ?? "").trim();
  const locality = (row.locality ?? "").trim();
  if (!address) return "no written address";
  if (address.length < 15) return "address too short";
  if (normalise(address) === normalise(locality)) return "address repeats the locality";
  const specific =
    (/\b(?:near|opposite|adjacent|behind|between|under)\b/i.test(address) && address.length >= 25) ||
    /\b(?:gurdwara|mandir|temple|hospital|institute|community hall)\b/i.test(address) ||
    /\b(?:plot|house|shop|building)\s*(?:no\.?\s*)?[a-z]?[- ]?\d+\b/i.test(address) ||
    /\b\d{1,3}\/\d{1,3}\b/.test(address);
  return specific ? null : "too broad for a map search";
}

const { data: rows, error } = await db
  .from("public_bhandaras")
  .select("id,slug,title,venue,address,locality,city,postal_code,organizer")
  .limit(1000);
if (error) {
  console.error("Could not read listings:", error.message);
  process.exit(1);
}

const issues = [];
for (const row of rows) {
  const problems = [];
  const addressProblem = addressIssue(row);
  if (addressProblem) problems.push(addressProblem);
  if (!row.postal_code) problems.push("no PIN code");
  if (normalise(row.address).includes(normalise(row.venue)) && normalise(row.venue).length > 6)
    problems.push("venue text repeated inside the address");
  if ((row.organizer ?? "").includes(";"))
    problems.push("organizer carries a dated source note");
  if (problems.length) issues.push({ id: row.id, title: row.title, problems });
}

// Coordinates live on the base table and are withheld from the public view.
let duplicateCoordinates = [];
if (env.SUPABASE_SERVICE_ROLE_KEY) {
  const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: coords } = await admin
    .from("bhandaras")
    .select("id,title,latitude,longitude")
    .eq("status", "approved")
    .limit(1000);
  const buckets = new Map();
  for (const row of coords ?? []) {
    if (row.latitude == null || row.longitude == null) continue;
    const key = `${row.latitude},${row.longitude}`;
    buckets.set(key, [...(buckets.get(key) ?? []), row.title]);
  }
  duplicateCoordinates = [...buckets.entries()]
    .filter(([, titles]) => titles.length > 1)
    .map(([key, titles]) => ({ coordinates: key, count: titles.length, titles }));
} else {
  console.warn("No service-role key: skipping the shared-coordinate check.");
}

const report = {
  generatedAt: new Date().toISOString(),
  listings: rows.length,
  withIssues: issues.length,
  issues,
  duplicateCoordinates,
};

const jsonFlag = process.argv.indexOf("--json");
if (jsonFlag !== -1 && process.argv[jsonFlag + 1]) {
  writeFileSync(process.argv[jsonFlag + 1], JSON.stringify(report, null, 2));
  console.log(`wrote ${process.argv[jsonFlag + 1]}`);
}

console.log(`\n${rows.length} approved listings, ${issues.length} with address issues\n`);
const tally = new Map();
for (const issue of issues) {
  for (const problem of issue.problems) tally.set(problem, (tally.get(problem) ?? 0) + 1);
}
for (const [problem, count] of [...tally.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(count).padStart(3)}  ${problem}`);
}
if (duplicateCoordinates.length) {
  console.log(`\n${duplicateCoordinates.length} shared coordinate group(s):`);
  for (const group of duplicateCoordinates) {
    console.log(`  ${group.coordinates} — ${group.count} listings`);
  }
}
console.log("\nFirst ten listings to fix:");
for (const issue of issues.slice(0, 10)) {
  console.log(`  - ${issue.title}: ${issue.problems.join("; ")}`);
}
