# Database

Migrations run in filename order using `npm run db:migrate`. The script uses a session advisory lock, one transaction per migration, and recorded SHA-256 checksums. Never edit an applied migration; add a new one. Use a dedicated Supabase project; the initial grant reset assumes this application owns its public schema.

## Data model

| Table | Access |
| --- | --- |
| profiles | Member’s own row; MFA admin read |
| contributors | Own application/status; MFA admin review |
| bhandaras | Own records; MFA admin; no raw anonymous access |
| bhandara_images | Owned listing metadata or MFA admin |
| reports / contact_messages | MFA admin only; server-only validated public ingress |
| moderation_actions | MFA admin only, including private notes |
| audit_logs | MFA admin read only; application roles cannot change/delete |
| alert_preferences / notifications | Own rows |
| site_settings | MFA admin |
| private.admins | Operator controlled, not an exposed API table |
| private.rate_limits | Server-only HMAC bucket keys |
| private.push_subscriptions / push_jobs | Server-only delivery data |

Public views deliberately use a narrow definer projection restricted to `status='approved'`. Base tables use RLS. All user writes happen through allowlisted security-definer RPCs, rather than broad row-edit grants. Internal helper functions use `search_path=''`. The service role bypasses RLS and must never be exposed.

## State transitions

`draft → pending → approved | changes_requested | rejected`

`changes_requested → pending`, `approved → cancelled | archived`.

Editing an approved or rejected listing creates a linked draft. The prior approved row stays intact until replacement approval, which archives it atomically. A partial unique index prevents multiple open revisions. Suspension/revocation archives the contributor’s currently approved listings; reinstatement does not silently republish them.

Timestamps are UTC `timestamptz`. UI times and recurring weekdays use Asia/Kolkata. Overnight sessions are supported, with a 24-hour cap for recurring sessions. Confirmation freshness is 30 minutes. Postal codes, coordinates, dates, required text, enums, lengths, foreign keys and image counts are constrained.

## Testing and growth

`npm test` creates an ephemeral PostgreSQL database using PGlite, declares Supabase-style roles/JWT helpers, then runs the actual migrations. Tests execute SELECT/INSERT/UPDATE/DELETE denial checks, positive RPC flows, ownership checks, MFA/session enforcement and private/public projections. Fixtures are test-only, never seeded into production.

After applying to staging, also test against the real Supabase REST/Auth/Storage surfaces. Verify no inherited permissive policies exist. Use `EXPLAIN (ANALYZE, BUFFERS)` for common discovery and queue queries with realistic staging volume. Full-text, status/campus/time, owner, inbox and audit indexes are included. Pagination is bounded: 12 public results, 20 admin/inbox rows, with one lookahead row. The sitemap currently caps at 5,000 approved records; partition it before the dataset exceeds that count.

The private storage bucket accepts only processed WebP. No anonymous/authenticated Storage write policy is installed. Public image access rechecks listing status on each request and returns no-store content. Periodic orphan-object reconciliation is an operator task; never delete referenced objects.
