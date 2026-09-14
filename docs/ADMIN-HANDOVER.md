# Admin command center handover

## Delivered

The existing app now separates admin email/password + mandatory TOTP from contributor email OTP. The public site and contributor layout are retained. Following the owner's final direction, admin pages extend the original cream, cobalt, lime, tomato and violet palette, Anton/Manrope typography, Bhandara wordmark and bold borders. Maximalist accents support a readable operational layout. The configurable Nycto greeting, overview totals, approval previews, report/message shortcuts, audit activity, desktop sidebar and mobile dialog navigation are implemented. Notification delivery and session security have dedicated protected pages. Existing moderation forms, feedback, version checks and confirmations remain in place.

Five original adult 3D anime swimsuit characters are integrated into the hero, approvals, security, messages and empty states. Generated with the built-in image tool, their transparent WebP deliverables total 243,080 bytes (about 237 KiB). The hero is 720×900, supporting art 580×725, and empty-state art 320×400. Transparent backgrounds blend with the site's existing palette. See the [final character prompt set and source manifest](../design-assets/admin-character-prompts.md). Generated masters remain outside the public directory; earlier vector sources remain available but are no longer selected. No photographic characters are used in the final interface.

## Main changed files

- `src/app/admin/layout.tsx`, `admin.css`, `admin-theme.css`, `(console)/layout.tsx`, `(console)/page.tsx`: separate visual shell, protected group, dashboard and scoped responsive design aligned with the original site.
- `src/app/admin/login/page.tsx`, `mfa/page.tsx`: separate authentication screens.
- `src/app/admin/(console)/[section]/…`, `settings/…`, `notifications/…`, `security/…`: existing queues moved without changing their URLs, plus new operational pages.
- `src/components/admin/{art,auth-frame,dashboard,login,navigation}.tsx`, `src/lib/admin-config.ts`: reusable UI and configuration.
- `src/components/site-frame.tsx`, `src/app/layout.tsx`: public/admin layout selection, with no client authorization decisions.
- `src/app/api/admin/auth/route.ts`, `src/lib/server/admin-auth.ts`, `guards.ts`, `supabase.ts`: provider password authentication, shared TOTP flow and server access checks.
- `src/app/api/auth/route.ts`, `src/app/auth/mfa/page.tsx`, `src/components/auth.tsx`: contributor OTP retained; legacy MFA hardened and redirected; admin sign-out integration.
- `src/app/api/command/route.ts`: privileged commands independently require password/session flags as well as full admin access.
- `supabase/migrations/202609140007_admin_password.sql`: additive password/TOTP/session policy and private delivery aggregation. Existing migrations, users and admin rows are preserved.
- `tests/admin-auth.test.ts`, `admin-guards.test.ts`, `database.test.ts`, `tests/e2e/public.spec.ts`: authentication, authorization, RLS and navigation regression coverage.
- `scripts/admin-preview.mjs`, `scripts/audit-admin.mjs`, `tests/admin-preview/`: isolated component review and browser QA. These are outside the Next application and are not shipped by `npm run build` or `npm start`.

## Authentication and security

Admin: `/admin/login` → origin/schema/IP/email limits → Turnstile `admin_login` → Supabase `signInWithPassword` → `getUser` identity verification → active private admin/password session check → `/admin/mfa` → existing or newly enrolled TOTP → provider `challengeAndVerify` → database access recheck and audit → `/admin`.

Contributor: `/auth/sign-in` → Turnstile `login` → `signInWithOtp` → email delivery → `verifyOtp` → requested contributor workspace/alerts. No contributor password was added.

Passwords are handled by Supabase Auth. There is no hardcoded password, local password comparison, `ADMIN_PASSWORD` variable or localStorage role. A valid nonadmin password attempt is denied after identity verification and the newly created session is signed out with local scope. Admin logout uses global scope. Provider errors are sanitized. MFA setup material is displayed only during enrollment, never logged, and removed from component state on success.

The database now requires all of: active `private.admins` UUID; live matching `auth.sessions` row; age under 12 hours; unexpired `not_after`; signed AMR containing `password` and `totp`; and AAL2. OTP plus TOTP and password plus a different second factor are denied. Claims are issued by Supabase Auth, never taken from user metadata or request bodies. See the provider's [JWT claims reference](https://supabase.com/docs/guides/auth/jwt-fields) and [TOTP guide](https://supabase.com/docs/guides/auth/auth-mfa/totp).

RLS, constrained RPCs, server validation, strict origins, rate limiting, Turnstile, HttpOnly cookies, production Secure cookies, CSP, private/no-store responses, audit trails and moderation confirmations remain. The UI displays unavailable states for failed data queries; no fabricated counts enter the real console.

## Supabase steps still required

No remote migrations or admin/account changes were performed in this implementation. The final audit supersedes the earlier connection failure: hosted PostgreSQL is now reachable, all 34 application function bodies match the local migration sequence (including password/TOTP guards), and the media bucket is private. Supabase email authentication is enabled and anonymous private-table reads are denied. However, `private.schema_migrations` is absent. This prevents the migration runner from recognizing the existing schema. Hosted login/TOTP and complete contributor acceptance still require live verification.

1. Keep the working connection string in ignored `.env.local`. Validate the server-only service role, rate-limit salt and Turnstile configuration. Keep `APP_ORIGIN=http://localhost:3000` for local development. `TRUSTED_PROXY` must match protected production ingress when hosting is chosen. Never put privileged credentials in `NEXT_PUBLIC_*` variables or chat.
2. Reconcile the existing database schema and the missing migration ledger before running `npm run db:migrate`. Do not blindly rerun the initial migration or reset the database. An operator must verify tables, constraints, policies, grants and functions, then record an audited baseline before applying future additive migrations. Function-body matches alone do not prove the entire schema matches.
3. Keep email OTP enabled and its email template configured with `{{ .Token }}`. Enable email/password and TOTP enrollment/verification in Auth. Set a strong provider-side password policy (12+ characters, a unique password-manager-generated password), appropriate Auth limits and short JWT lifetime. App-level rate limits do not cover direct provider Auth requests; configure provider protections too.
4. Use a dedicated existing Auth account for administration. Securely set its password using Supabase Auth's operator tools or a trusted server-side `auth.admin.updateUserById` operation. Do not paste a password into source, shell arguments, database SQL, logs or this chat. No app recovery route was added; use the trusted operator recovery process.
5. Check that the exact Auth UUID is already active in `private.admins`. Only if it needs provisioning, run `npm run db:bootstrap-admin -- <existing-auth-user-uuid>`. This explicit operator script activates the named user; it does not remove other admins. Preserve temporary admins until the replacement account has passed acceptance.
6. Configure local/staging/production origins, Turnstile allowed hostnames, SMTP and Auth abuse controls. The application validates the distinct `admin_login` action. Changing build-time public keys requires a restart/rebuild.
7. Configure the notification worker, VAPID credentials and scheduler before expecting push delivery. The dashboard reports stored totals, not a live scheduler health probe.

## Exact local test sequence

1. Finish the setup above. In PowerShell at `C:\Coding\site bhandara`, run `npm run dev` and leave the terminal running. Open `http://localhost:3000/admin/login`.
2. Enter the admin's email/password and complete Turnstile. An incorrect password must show a generic credential error. A valid ordinary member account must be denied and must not leave an admin session.
3. After a valid admin password, the app opens `/admin/mfa`. Click **Set up / open authenticator**. On first enrollment, add the private key to a TOTP authenticator; on subsequent sign-ins the existing factor is selected. Enter its current six-digit code. Wrong/expired codes must show an error; a valid code opens `/admin`.
4. Confirm actual queue counts and audit events. Review a synthetic staging contributor, verify it, submit a staging listing through that contributor's OTP session, approve/request changes/reject as admin, and resolve a staging report. Confirm public visibility changes only after approval and the audit records each decision.
5. In a separate browser context, sign in as an ordinary contributor using email OTP. `/admin` must go to admin login; direct privileged commands must return 403. Anonymous requests must return 401. Password-only admin sessions must go to MFA and must not mutate admin data.
6. Sign out everywhere. Revisit admin pages and confirm sign-in is required. In staging, test expiry and explicit role/session revocation. Revoke only designated test sessions/admins; do not remove the owner's or temporary admin's access before acceptance.

If verification is unconfigured or fails to load, the real login remains disabled and explains the unavailable check. This is not an authentication failure to bypass.

## Review the interface before service setup

Run `node scripts/admin-preview.mjs`, then open `http://127.0.0.1:3102/admin`. This loopback-only fixture renders the actual dashboard/navigation/form components with a prominent synthetic-data label. Its API middleware refuses writes. It loads no Supabase clients and is not an admin bypass. The fixture can test layout and UI states; it cannot prove live authentication or database connectivity. Stop it with Ctrl+C when finished.

Use `/admin?empty` on that fixture for empty states. The fixture's non-dashboard destinations display a representative moderation layout, not live queues. The actual application contains the real protected pages.

## Verification record

Final WebP integration passed `npm run check`: lint, TypeScript, 123 unit/database tests and the production build. The public regression suite passed 21 tests across Chromium, Edge and WebKit. The admin browser audit passed 144 responsive cases, 33 anonymous route checks and 24 accessibility scans, with zero axe violations or page errors. Mobile drawer Escape/focus restoration and mocked password/TOTP UI transitions passed in all three browsers. Firefox could not launch in this Windows runtime and is not claimed as tested.

Results are recorded in `docs/admin-evidence/results.json` and the browser screenshots next to it. Run `npm run check`, then `node scripts/audit-admin.mjs` with the app and preview servers running. The SQL suite runs the actual migrations in PGlite with simulated signed-claim inputs and Auth session tables. Provider calls are mocked in authentication unit tests. Browser UI transitions use synthetic responses, while anonymous route redirects run against the actual Next app.

Hosted Supabase password login, TOTP enrollment, SMTP delivery, CAPTCHA verification, session refresh and live moderation still require staging acceptance. Earlier unrelated findings in `docs/QA-AUDIT-2026-09-14.md` remain tracked; this admin redesign is not a production-readiness claim. Hosting, domain and private repository remain deferred. No Docker or Vercel was introduced.
