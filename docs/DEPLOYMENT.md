# Deployment

The production site is hosted at [bhandara-samiti.vercel.app](https://bhandara-samiti.vercel.app). This repository can also run on a standard persistent Node.js host if the owner changes hosting later. No Docker, containers or Kubernetes are required.

## Build and process

Vercel builds from the reviewed GitHub release. For a self-hosted deployment, use the process below.

1. Use a maintained Node.js release, at least 22 (local validation used Node 24).
2. Run `npm ci`, populate the environment, then `npm run check`.
3. Apply reviewed migrations to **staging** with an operator database connection. Run hosted acceptance checks before production migration.
4. Run `npm run start -- --hostname 127.0.0.1 --port 3000` behind TLS termination. Use the host’s process manager to restart on failure. Do not run `next dev` publicly.
5. Use `/api/health` for process liveness. This endpoint deliberately does not claim database or email readiness. Use an authenticated staging canary for provider readiness.

Public `NEXT_PUBLIC_*` variables are embedded at build time. Server credentials are runtime variables. Store secrets in the host’s secret manager or an access-restricted environment file outside the checkout. The migration database URL does not belong in the web process after setup.

## Domain and ingress

After the owner chooses a domain, set the exact HTTPS origin in `APP_ORIGIN`, Supabase Auth and the Turnstile hostname allowlist. Issue a valid TLS certificate through the selected host. Point DNS to the host. If using Cloudflare, use Full (strict) TLS and appropriate WAF/bot rules.

For a VPS, `deploy/nginx.conf.example` and `deploy/bhandara.service.example` provide a starting point. Substitute the operator’s actual domain, paths and user. Nginx must overwrite `X-Real-IP`; keep Node bound to loopback. With Cloudflare, either restore client IP only from Cloudflare’s published trusted ranges at Nginx, or block direct origin access and use the Cloudflare header mode. Never trust an arbitrary forwarded header.

Reject requests above 6 MB before Node. Apply rate limits to auth, public forms and discovery paths at the edge; tune separately from application account/IP limits. Keep private/API responses out of shared caches. Cache hashed `/_next/static` and committed artwork. Avoid full-page edge caches with nonce-based dynamic CSP.

## Jobs and operations

Schedule `POST /api/jobs/notifications` every minute with `Authorization: Bearer <CRON_SECRET>` using the host’s protected scheduler. Never put the secret in a query string. Jobs process up to 25 notifications, with up to five devices per user and five attempts. Set the worker’s execution limit to accommodate a batch or reduce the batch size to fit the chosen host. Ensure the job runner supports the resulting duration before enabling delivery.

Configure monitoring for 5xx, auth spikes, upload failures, unavailable database reads, query latency, queue backlog/attempt exhaustion, failed backups and storage cleanup events. Keep PII and session material out of analytics. No analytics vendor or paid monitoring service is installed.

## Backups, recovery and release

- The **project owner** owns the backup policy and grants an operations maintainer access after the hosting decision.
- Enable provider database backups with a documented frequency, retention, RPO and RTO appropriate to the chosen plan. Do not assume a paid PITR feature exists.
- Database backups do not by themselves guarantee that Storage objects are backed up. Define encrypted, access-controlled copies of required media and track object/database consistency.
- Rehearse restoration into a separate staging project: apply the matching schema version, restore records and media, reconfigure Auth/environment, then test public approval visibility, private-record denial, MFA, uploads and audit preservation. Record duration and discrepancies.
- Require a reviewed PR, passing CI, staging sign-off and the restore record before the first release. Promote one immutable build. Keep the previous build ready for application rollback; database rollback needs a reviewed forward repair/migration, not an untested down-script.
- Complete operator/legal details on privacy and terms pages, choose retention periods and connect the creator support link before public launch.

No domain registration, hosting purchase, database mutation, admin provisioning or deployment was performed during local code authoring.
