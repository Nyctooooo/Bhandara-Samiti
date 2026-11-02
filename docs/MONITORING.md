# Monitoring and alerts

The application has no error tracking or uptime monitoring wired in yet. These
are the accounts and checks to add before the site is treated as reliable. None
of them require code changes beyond a DSN and a URL.

## 1. Errors — Sentry (free tier is enough)

1. Create a Next.js project at sentry.io and copy the DSN.
2. Add `SENTRY_DSN` (server) and `NEXT_PUBLIC_SENTRY_DSN` (browser) to Vercel.
3. `npx @sentry/wizard@latest -i nextjs` — accept the defaults; it adds
   `instrumentation-client.ts`, `sentry.server.config.ts` and wraps
   `next.config.ts` with `withSentryConfig`.
4. Set the sample rate low (`tracesSampleRate: 0.1`) so the free tier lasts.
5. Alert rule to create first: **any new issue** plus **error count > 10 in 5
   minutes**.

What will surface immediately: `fail()` already logs
`{"event":"request_failed","type":...}` for unexpected errors, so those become
issues even before any route-specific instrumentation.

## 2. Uptime — BetterStack or Healthchecks.io

- Monitor `GET /api/health` every 60 seconds from one region.
- The route returns non-200 when Supabase is unreachable, so a failing check
  means the database, not just the page, is down.
- Add a second check on `https://<domain>/bhandaras` expecting HTTP 200 and the
  text `Showing` so a broken render (not just a dead origin) pages you.

## 3. Cron

`vercel.json` schedules two jobs:

| Path | Schedule | What it does |
|---|---|---|
| `/api/jobs/notifications` | daily, 09:00 | drains the push queue |
| `/api/jobs/evidence` | daily, 03:00 | deletes expired private evidence |

Both schedules are daily because the Vercel Hobby plan rejects anything more
frequent. On Pro, change the notifications path to `*/15 * * * *` so alerts are
not held for a day.

Both require `CRON_SECRET` in the environment; Vercel sends it as
`Authorization: Bearer $CRON_SECRET`. Check **Vercel → Cron Jobs** weekly for
non-200 responses. Without `CRON_SECRET`, both return 503 by design.

Push delivery additionally needs `VAPID_SUBJECT`, `VAPID_PRIVATE_KEY` and
`NEXT_PUBLIC_VAPID_PUBLIC_KEY`. Until those exist, the notifications job reports
"Push delivery is not configured" and no alerts are sent.

## 4. Database

- Supabase → Database → **Backups**: confirm the daily backup exists, then
  actually restore one into a scratch project once. An untested backup is not a
  backup.
- Add a weekly read-only query for anomalies: approved listings with no
  `confirmed_at` in 30 days, and listings whose `latitude`/`longitude` match
  another listing exactly.

## 5. What is deliberately not collected

- No third-party analytics and no session recording.
- No user identifiers in logs; `fail()` records the error class only.
- PII stays in Postgres behind RLS; nothing sensitive is written to logs.

## 6. Known open risks

Recorded in [PROJECT.md](../PROJECT.md): two dependency advisories (`next`,
`zod`) have no published fix at the pinned versions, and readable listing slugs
plus the freshness-confirmation migration are written but not yet applied to the
production database.
