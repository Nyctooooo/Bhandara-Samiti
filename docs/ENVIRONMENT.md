# Environment

Copy `.env.example` to `.env.local` and populate values locally. The supplied Supabase URL/publishable key are already saved in `.env.local`; this file is ignored. Do not put secrets in chat or commit them. Never prefix privileged keys with `NEXT_PUBLIC_`.

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL; build-time public configuration |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable client key, constrained by grants/RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only contact, rate-limit, media and push operations |
| `DATABASE_URL` | Operator-only migrations/admin bootstrap; unnecessary in the web server after setup |
| `APP_ORIGIN` | Exact origin, no trailing slash; local `http://localhost:3000`, production HTTPS domain |
| `TURNSTILE_SECRET_KEY` | Server verification secret |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Widget key; rebuild when changed |
| `RATE_LIMIT_SALT` | Random secret, at least 32 bytes; HMAC-protects rate-limit identifiers |
| `TRUSTED_PROXY` | `vercel`, `cloudflare`, or `nginx`; configure the corresponding protected ingress before setting |
| `BUY_ME_A_COFFEE_URL` | Owner’s actual `https://buymeacoffee.com/<profile>` link |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push public key; rebuild when changed |
| `VAPID_PRIVATE_KEY` | Matching server-only private key |
| `VAPID_SUBJECT` | Operator-controlled `mailto:` or HTTPS contact for Web Push |
| `CRON_SECRET` | Random bearer secret for the push/maintenance scheduler |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Optional MapLibre-compatible public style URL; no separate browser key is needed by this app |
| `NEXT_PUBLIC_MAP_ALLOWED_ORIGINS` | Optional HTTPS tile/style origins added to the Content Security Policy `connect-src` |
| `GEOCODING_PROVIDER` | Explicitly select `geoapify`, `mapbox`, or `nominatim`; no provider is selected when unset |
| `GEOAPIFY_API_KEY` | Server-only Geoapify API key used for forward geocoding, reverse geocoding, and import geocoding; never expose in the browser |
| `MAPBOX_GEOCODING_API_KEY` | Server-only Mapbox geocoding key when `GEOCODING_PROVIDER=mapbox`; never expose in the browser |
| `DATASET_FILE` | Optional local importer workbook path; never needed by the web server or Vercel deployment |

`node scripts/check-environment.mjs` prints missing names without values. Generate random values with a trusted local secret manager. Keep public and private VAPID values paired. The coffee button deliberately stays disabled until the real creator profile exists.

## Production email and map configuration

### Resend / Supabase Auth SMTP

The application code itself is correct when OTP emails fail with the generic message. The underlying issue is external: Resend remains in testing/sandbox mode until a verified sending domain exists, and a matching sender address is configured in Supabase Auth. In production, configure:

1. A verified Resend domain and sender address on that domain.
2. Supabase Auth custom SMTP details using `smtp.resend.com` and the provider's current port setting.
3. SMTP username `resend` and the Resend API key entered only in Supabase Auth's SMTP password field.
4. A `From` address that uses the verified domain, not a personal or test alias.

This is operational setup outside the application code. The app should continue returning the generic OTP error unless the provider accepts the recipient address.

### Map and geocoding

Use a MapLibre-compatible style URL in `NEXT_PUBLIC_MAP_STYLE_URL` if street tiles are needed. This app does not consume a separate browser map-key variable. If the style provider requires a browser credential, use a provider-issued public, origin-restricted credential in its style URL. Address lookup is server-side: set `GEOCODING_PROVIDER=geoapify` and `GEOAPIFY_API_KEY`, or explicitly select another supported provider with its server-only key. Missing provider configuration leaves geocoding unavailable; it never selects a provider silently.

## Dataset audit

`npm run import:dataset -- --file=<workbook.xlsx> --report=<report.json>` performs a dry-run audit only. It can compare against existing records using `DATABASE_URL`, and it geocodes sequentially through the shared server-side provider when coordinates are absent. Rows that cannot be validated or conservatively deduplicated require manual review. Database writes are deliberately disabled; `--apply` is rejected.

## Supabase settings to finish after coding

1. Apply migrations to a dedicated staging project through the migration script. Keep staging and production separate.
2. Enable email OTP. Update the Supabase email template to show `{{ .Token }}` instead of requiring an email link; set an OTP expiry of 10 minutes and production SMTP under an owner-controlled sender.
3. Configure Site URL and allow only intended HTTPS/local redirect origins. The app itself uses in-page OTP verification, not a callback redirect.
4. Enable email/password authentication for admins while retaining email OTP for contributors. Configure a strong provider-side password policy (at least 12 characters; use a unique password from a password manager). Enable TOTP enrollment and verification. Use a short JWT lifetime, session expiry and provider-side auth limits. Check available settings for the selected Supabase plan.
5. Create a Turnstile widget for the exact local/staging/production hostnames. The server validates the expected hostname and per-form action (`admin_login`, `login`, `contact`, `report`). Do not bypass verification in production.
6. Provision the first admin using the explicit existing Auth UUID and the operator script. Set that existing user's password securely through Supabase Auth. Open `/admin/login`, enter email/password, enroll an authenticator and verify TOTP. No public admin signup route exists. Existing temporary admins are preserved. See [admin handover](ADMIN-HANDOVER.md) for exact local acceptance steps.

Build-time `NEXT_PUBLIC_*` changes require a rebuild. Missing write/security configuration results in visible unavailable states, never fake success. Missing database migrations results in unavailable discovery, never fabricated listings.
