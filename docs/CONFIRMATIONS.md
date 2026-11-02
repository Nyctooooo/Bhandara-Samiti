# Serving confirmations

The public site promises a **latest confirmation** on every listing. Until now
nothing could produce one: `confirm_serving` requires a signed-in contributor or
admin, and there are no contributors. This flow closes that gap without giving
hosts accounts.

## How it works

1. An owner opens a listing in `samiti-hq`. The page shows **Host confirmation
   link** — a single-use URL like `https://…/confirm/<token>`.
2. That link is sent to the host by whatever channel already works (WhatsApp,
   SMS, a phone call).
3. The host opens it and taps **Yes, we are serving** or **Not serving today**.
4. The database records `confirmed_at` (or `serving_ended_at`) exactly as
   `confirm_serving` would, and queues the usual push notification.
5. The listing page shows the fresh confirmation, and the link is spent.

## Rules enforced in the database

| Rule | Why |
|---|---|
| Link is single-use | A forwarded link cannot confirm twice |
| Link expires after 21 days | Old links cannot resurrect a stale schedule |
| Only approved listings can be confirmed | Matches the public boundary |
| Confirmation only inside, or up to 3 hours before, a scheduled session | Stops a host confirming a meal that is not imminent |
| An ended session cannot be confirmed | The honest answer there is "not serving" |
| One live link per listing | Re-opening the review page reuses it, so the table does not grow |

Every rule lives in `public.confirm_serving_via_link`, not in the API route. The
route only validates the token's shape and forwards the answer.

## Applied state

Both migrations are **applied to production** (3 November 2026) and recorded in
`supabase_migrations.schema_migrations`, which now holds 26 rows:

- `202611030001_readable_listing_slugs`
- `202611030002_serving_confirmation_links`

Verified against the live database:

| Check | Result |
|---|---|
| `private.confirmation_links` | exists |
| `confirmation_target`, `confirm_serving_via_link`, `mint_confirmation_link` | exist |
| `bhandaras_readable_slug` trigger | present |
| One-tap submission (live site) | 303 → `?done=not_serving`, `serving_ended_at` set, version incremented, link consumed once |
| Reusing a consumed link | refused: "This confirmation was already recorded" |
| Confirming at 03:30 IST for an 11:00 session | refused: "There is no serving session nearby to confirm" |
| Slug derivation | `atal-canteen-opposite-25-block-trilokpuri-trilokpuri-789961` |

### Two traps worth remembering

- **Do not use `npm run db:migrate` here.** The repo runner reads
  `private.schema_migrations`, which stopped being updated on 2026-09-14 (9 rows
  while Supabase records 26). It would replay roughly fourteen migrations that
  are already applied.
- **`supabase/.temp/linked-project.json` points at the trial project**
  (`bhandara tria`), not production. Link production explicitly before any
  `supabase db push`.

## Still opt-in

The readable-slug **backfill** for the 58 existing listings stays commented out
in `202611030001_readable_listing_slugs.sql`. New listings get readable slugs
now; rewriting the published URLs would break links already shared, so that is a
separate decision.

No environment variable is required — the token is the credential.

## What is deliberately not built

- **No email sending.** There is no transactional mail provider in this project,
  so links are copied and pasted rather than emailed. Adding Resend or Postmark
  is the next step if this becomes the normal path.
- **No visitor-side feedback.** Anyone can already press "Report incorrect
  information"; a second end-user signal would need moderation capacity that
  does not exist yet.
- **No automatic reminders.** Nothing chases a host who ignores the link; that
  is a scheduling feature, not a confirmation one.
