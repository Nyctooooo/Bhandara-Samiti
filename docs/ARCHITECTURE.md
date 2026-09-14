# Architecture

Next.js App Router, React Server Components, strict TypeScript and Tailwind CSS. Target runtime: a standard Node.js 22+ server, with no Docker and no Vercel dependency. Supabase hosts Auth, PostgreSQL and private Storage. The domain and hosting provider are intentionally deferred by the owner.

## Boundaries

- `src/app`: public pages, contributor/admin server-rendered workspaces, and route handlers.
- `src/components`: approved Figma layouts, accessible forms and the small client-side interaction layer.
- `src/lib/domain.ts`: strict input schemas, IST schedule logic and serving freshness.
- `src/lib/server`: server-only authenticated/public/privileged clients and request guards.
- `supabase/migrations`: schema, grants, RLS, state transitions, audit, search, media metadata and push queue.
- `tests`: domain, transport, image processing, real PostgreSQL policy tests via PGlite, and Playwright browser checks.

Figma source: https://www.figma.com/design/Kfnyilrq6O0z3turm2fHjk?node-id=161-2. Desktop and mobile homepage structures are separate responsive compositions; navigation is shared by device-appropriate surfaces. Original artwork is committed in `public/art`. The reference’s contributor “publish” action becomes “submit for review” as required by the engineering specification. No design sample listings are used as real meals.

## Authentication and authority

Email OTP sign-in creates a normal member account. Session tokens live in server-managed HttpOnly cookies; no Supabase browser client or localStorage token persistence is used. The proxy refreshes sessions, and the server validates the user independently. Contributor applications begin pending. Only an operator-provisioned admin can verify them.

An admin signs in at `/admin/login` with Supabase email/password and then completes TOTP at `/admin/mfa`. Admin access requires signed password and TOTP AMR claims, AAL2, an active `private.admins` record and a live Auth session younger than 12 hours. Admin eligibility alone grants no access to administrative data. The same predicate applies inside PostgreSQL, independently of the UI and route guards. Legacy `/auth/mfa` redirects to the new route; legacy MFA API actions delegate to the password-gated helper.

The `(console)` route group protects dashboard, queues, settings, notifications and security without wrapping `/admin/login` in its own authentication guard. `SiteFrame` selects public or admin presentation only; it makes no authorization decisions. Dashboard data stays server-rendered. Sidebar/drawer and forms are small client components. All admin CSS is scoped under `.admin-root`.

## Writes

`POST /api/command` parses a discriminated strict Zod schema, verifies session/role, applies an action-specific distributed rate limit and invokes one constrained RPC using the user’s JWT. Authenticated users receive SELECT grants with RLS; they receive no direct INSERT/UPDATE/DELETE grants. RPC functions use an empty search path and check authority before changing rows.

Draft edits increment `version`; submissions and moderation compare the expected version. A revision is a new draft linked by `replaces_id`. Approval atomically archives the prior public version. Approval and subscriber notification creation happen in the same transaction. Stale or duplicate state transitions fail rather than replaying.

Public contact/report ingestion and processed image uploads use narrowly scoped server-only service-role calls. Every route checks origin, validates its input and fails closed if necessary configuration is missing. No service key is returned to a browser.

## Discovery and notifications

The safe public views expose approved business fields only. PostgreSQL full-text search, schedule/category/campus filters and geographic distance are evaluated before bounded pagination. A regular schedule is not a live confirmation; “Serving now” requires a current session and a confirmation no older than 30 minutes.

An area subscription creates an in-app inbox. Optional Web Push uses a private subscription table and leased outbox jobs, with bounded retries. A hosting scheduler calls the protected notification job every minute. Push is a heads-up; the live listing is the source of truth. The service worker intentionally caches no meal content.

## Explicit operational dependencies

Hosted Auth/Storage integration, real OTP delivery, MFA enrollment, Turnstile, live push delivery, project-specific SQL query plans, external security review, backup restoration and real-device QA require the configured staging environment. PGlite runs PostgreSQL policy logic locally; it does not emulate the Supabase Auth or Storage services.

The current map uses truthful relative coordinate positions with links to external directions. It is not a street basemap or a turn-by-turn engine. No paid mapping service has been purchased.
