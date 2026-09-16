import { writeFile, mkdir, readdir, readFile } from "node:fs/promises";
process.loadEnvFile(".env.local");
const base = "http://localhost:3100",
  out = "docs/audit-evidence";
const expectedOrigin = process.env.APP_ORIGIN || base;
await mkdir(out, { recursive: true });
const report = {
  time: new Date().toISOString(),
  environment: {},
  requests: [],
  supabase: [],
  scan: [],
};
for (const key of [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "DATABASE_URL",
  "TURNSTILE_SECRET_KEY",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "RATE_LIMIT_SALT",
  "VAPID_PRIVATE_KEY",
  "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
  "CRON_SECRET",
  "TRUSTED_PROXY",
  "BUY_ME_A_COFFEE_URL",
])
  report.environment[key] = Boolean(process.env[key]);
async function probe(
  path,
  method = "GET",
  body,
  origin = expectedOrigin,
  contentType = "application/json",
) {
  const r = await fetch(base + path, {
    method,
    headers: { Origin: origin, "Content-Type": contentType },
    body:
      body === undefined
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const text = await r.text();
  report.requests.push({
    path,
    method,
    origin,
    status: r.status,
    headers: Object.fromEntries(r.headers),
    body: text.slice(0, 1800),
  });
}
for (const route of [
  "/api/command",
  "/api/auth",
  "/api/samiti-hq/auth",
  "/api/push",
  "/api/media",
  "/api/public/contact",
  "/api/public/report",
]) {
  await probe(route, "POST", {}, "https://evil.example");
  await probe(route, "POST", {});
}
await probe("/api/media/11111111-1111-4111-8111-111111111111", "DELETE");
await probe("/api/command", "OPTIONS", undefined, "https://evil.example");
await probe("/api/auth", "POST", "{");
await probe("/api/auth", "POST", "{}", expectedOrigin, "text/plain");
await probe("/api/auth", "POST", {
  action: "login",
  email: "invalid",
  token: "",
});
await probe("/api/public/contact", "POST", {
  payload: {
    name: "Visitor",
    email: "test@example.test",
    subject: "QA invalid payload",
    message: "x".repeat(4001),
  },
  token: "",
});
await probe("/api/public/contact", "POST", {
  payload: {
    name: "Visitor",
    email: "test@example.test",
    subject: "QA valid shape",
    message: "Local readiness probe only.",
  },
  token: "",
});
await probe("/api/public/contact", "POST", "x".repeat(17000));
await probe("/api/public/invalid", "POST", {});
await probe("/api/bhandaras?page=-1");
await probe("/api/bhandaras");
await probe("/api/bhandaras/not-a-slug");
await probe("/api/media/invalid");
await probe("/api/jobs/notifications", "POST", {});
await probe("/api/health");
for (const table of [
  "public_bhandaras",
  "contributors",
  "reports",
  "contact_messages",
  "audit_logs",
  "bhandaras",
]) {
  try {
    const r = await fetch(
      process.env.NEXT_PUBLIC_SUPABASE_URL +
        `/rest/v1/${table}?select=*&limit=1`,
      {
        headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
        signal: AbortSignal.timeout(8000),
      },
    );
    const data = await r.json();
    report.supabase.push({
      table,
      status: r.status,
      code: data.code,
      rows: Array.isArray(data) ? data.length : undefined,
      keys:
        Array.isArray(data) && data.length ? Object.keys(data[0]) : undefined,
    });
  } catch (e) {
    report.supabase.push({ table, error: e.cause?.code || e.name });
  }
}
async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = dir + "/" + entry.name;
    if (entry.isDirectory()) {
      if (
        ![
          "node_modules",
          ".git",
          "design-assets",
          "art",
          "audit-evidence",
          "playwright-report",
          "test-results",
        ].includes(entry.name)
      )
        await scan(p);
    } else if (
      /\.(?:tsx?|m?js|json|ya?ml|md|sql|example|log)$/.test(entry.name) ||
      entry.name.startsWith(".env")
    ) {
      if (entry.name === "package-lock.json") continue;
      const s = await readFile(p, "utf8");
      const found = [];
      for (const [label, re] of [
        ["supabase-secret", /sb_secret_[A-Za-z0-9_-]{15,}/],
        ["private-key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
        [
          "jwt",
          /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/,
        ],
        ["postgres-credentials", /postgres(?:ql)?:\/\/[^\s:@]+:[^\s@]+@/],
      ])
        if (re.test(s)) found.push(label);
      if (found.length) report.scan.push({ file: p, patterns: found });
    }
  }
}
await scan("src");
await scan(".next/static");
await scan("scripts");
await scan("deploy");
await scan("docs");
await writeFile(out + "/http.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
