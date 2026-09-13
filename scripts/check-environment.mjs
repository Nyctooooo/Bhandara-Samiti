try {
  process.loadEnvFile(".env.local");
} catch {}
const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "APP_ORIGIN",
  "TURNSTILE_SECRET_KEY",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "RATE_LIMIT_SALT",
  "TRUSTED_PROXY",
];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing variable names: ${missing.join(", ")}`);
  process.exitCode = 1;
} else
  console.log(
    "Required variable names are populated; live provider validation remains necessary.",
  );
if (process.env.APP_ORIGIN && !process.env.APP_ORIGIN.startsWith("https://"))
  console.log("Local HTTP origin set. Production requires HTTPS.");
