import { readdir, readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
process.loadEnvFile(".env.local");
const privateNames = ["SUPABASE_SERVICE_ROLE_KEY", "DATABASE_URL", "TURNSTILE_SECRET_KEY", "RATE_LIMIT_SALT", "VAPID_PRIVATE_KEY", "CRON_SECRET", "RESEND_API_KEY", "RAZORPAY_KEY_SECRET"];
const known = privateNames.filter(name => process.env[name]?.length >= 12);
const findings = [];
let scanned = 0;
async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (!["node_modules", ".git", ".codex", ".agents", "test-results", "playwright-report", ".sites-runtime"].includes(entry.name)) await scan(path);
    } else if (/\.(tsx?|m?js|cjs|json|md|sql|ya?ml|example)$/.test(entry.name) || entry.name === ".env.local") {
      if (entry.name === "package-lock.json" || (await stat(path)).size > 8_000_000) continue;
      const contents = await readFile(path, "utf8");
      scanned++;
      const matches = known.filter(name => contents.includes(process.env[name]));
      for (const [name, pattern] of [
        ["private-key-block", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
        ["secret-api-key-pattern", /sb_secret_[A-Za-z0-9_-]{20,}/],
        ["database-credential-pattern", /postgres(?:ql)?:\/\/[^\s:'"]+:[^\s@'"]{8,}@/],
        ["resend-key-pattern", /\bre_[A-Za-z0-9_]{25,}/],
      ]) if (pattern.test(contents)) matches.push(name);
      if (matches.length) findings.push({ path, labels: matches, expectedLocalSecretFile: entry.name === ".env.local" });
    }
  }
}
await scan(".");
const historyFindings = [];
let historyCommits = 0;
try {
  const commits = execFileSync("git", ["rev-list", "--all"], { encoding: "utf8" }).trim().split("\n").filter(Boolean);
  historyCommits = commits.length;
  for (const commit of commits) {
    const paths = execFileSync("git", ["ls-tree", "-r", "--name-only", commit], { encoding: "utf8" }).trim().split("\n");
    for (const path of paths.filter(p => /\.(tsx?|m?js|json|md|sql|ya?ml|example)$/.test(p) || /(^|\/)\.env/.test(p))) {
      const contents = execFileSync("git", ["show", `${commit}:${path}`], { encoding: "utf8", maxBuffer: 16_000_000 });
      const labels = known.filter(name => contents.includes(process.env[name]));
      if (/sb_secret_[A-Za-z0-9_-]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|postgres(?:ql)?:\/\/[^\s:'"]+:[^\s@'"]{8,}@/.test(contents)) labels.push("secret-pattern");
      if (labels.length) historyFindings.push({ commit: commit.slice(0, 12), path, labels });
    }
  }
} catch { historyFindings.push({ error: "HISTORY_SCAN_INCOMPLETE" }); }
await mkdir("docs/final-audit-evidence", { recursive: true });
const report = { time: new Date().toISOString(), scannedTextFiles: scanned, scope: "Working tree, built output and reachable Git commits; exact configured private values plus secret-like patterns. Values never included. This is a bounded heuristic scan, not a secret-scanner certification.", findings, historyCommits, historyFindings };
await writeFile("docs/final-audit-evidence/secret-locations.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
