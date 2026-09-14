# Security

## Enforced in code

- HttpOnly, SameSite=Lax session cookies; Secure in production. No browser-side Supabase session store.
- Server user validation and database authorization on privileged operations. Admins require signed password and TOTP authentication-method claims, AAL2, an active role and a live Auth session capped at 12 hours. Email OTP alone cannot establish admin access, even after TOTP elevation.
- Strict Zod allowlists and separate database allowlists. Contributors cannot supply ownership, verification, approval or status fields.
- RLS and SELECT-only grants on exposed base tables. Private tables are outside the exposed schema. Explicit RPC grants replace broad direct DML.
- Version checks and transactional moderation. Approved records cannot be edited in place by contributors.
- Exact origin checks for cookie-authenticated state changes; no permissive CORS.
- Endpoint/action-specific distributed rate limits backed by an atomic PostgreSQL function. Turnstile verifies hostname and action for public message/report, contributor OTP and admin password entry forms. Auth email limits use HMAC identifiers. Successful nonadmin password sign-ins through the admin endpoint are denied and their newly created session is signed out locally.
- Nonce-based script CSP with `strict-dynamic`, object blocking, frame-ancestors none, base-uri/form-action restrictions, HSTS, nosniff, referrer and permissions policies. `unsafe-eval` is development-only. Inline style permission is intentionally retained for responsive map positions, Next Image sizing and Turnstile; arbitrary scripts are never permitted.
- Plain-text user content rendered through React escaping. No application `dangerouslySetInnerHTML`, user-authored HTML or SQL interpolation.
- Bounded request streams, file size/pixel limits, actual decoder/extension/MIME matching, still-image validation, WebP re-encoding and metadata stripping. Random object paths, five images per editable owned listing, private bucket, ownership/status recheck after upload.
- Public image reads check approval each time and do not cache private content. No private bucket URL or original filename is returned.
- Fixed push-provider endpoint allowlist prevents arbitrary server requests. Queued delivery uses leases, capped retries, and expiring notifications. Jobs require a bearer secret.
- Redacted application errors. Audit triggers record actor, operation and status transitions without copying descriptions, contacts or secrets into metadata. Application actors cannot mutate audit logs.

## Ingress is part of the security boundary

Rate-limit identity depends on a trustworthy proxy. `TRUSTED_PROXY=nginx` reads `X-Real-IP`, which Nginx must overwrite. `TRUSTED_PROXY=cloudflare` reads `CF-Connecting-IP`; choose it only after restricting origin access to Cloudflare. Do not forward a visitor-supplied header unchanged or trust arbitrary X-Forwarded-For values. Production fails closed when proxy identity/configuration is unavailable.

Configure edge limits for all discovery routes (`/`, `/bhandaras`, `/map`, `/regular-places`, `/search`) as well as `/api/*`. Direct Supabase public read access remains possible by design; configure provider database timeouts/API limits and monitor query load. Public queries are bounded and indexed. The application API limiter alone is not claimed to protect the provider’s direct REST hostname.

Set Supabase Auth session/JWT settings and provider-side email limits before launch. Never expose the service-role or database credentials to a browser, CI logs, public repository or third-party diagnostics. Rotate any leaked privileged credential and audit its use.

## Review and incident response

1. Pause submissions in admin if information integrity is at risk. Revoke an affected admin through `private.admins.active=false`, revoke its Auth sessions, and rotate exposed credentials.
2. Preserve access-controlled audit evidence; do not dump tokens or private messages into logs.
3. Identify affected approved records and archive/correct them through audited actions.
4. Restore into staging and verify data/permissions before production recovery.
5. Record cause, impact, mitigation and owner notification through the owner’s agreed incident process.

External security review, real hosted Auth/Storage negative testing, final infrastructure configuration and restore rehearsal remain release gates. This is not a claim of an independently audited or invulnerable system. Open a private security report through the owner’s private repository once created; do not file secret-bearing public issues.

## Known operational limits

- Push delivery is at-least-once. An interrupted worker can cause a repeated notification; its browser tag collapses matching listing alerts. Delivery is not guaranteed by the browser provider.
- Deleting an image may leave an inaccessible orphan if Storage cleanup fails. The app logs a redacted cleanup event; operators must reconcile unused objects.
- Legal/operator disclosures and final retention periods for applications/messages/audit records need owner review before launch.
- Session expiry, SMTP, CAPTCHA and device-push delivery cannot be accepted from local policy tests alone.
