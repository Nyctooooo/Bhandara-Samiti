# Bhandara Samiti

Responsive community meal discovery, verified contributor submissions and private MFA-protected admin review, built from the approved Figma design. Next.js, React, strict TypeScript, Tailwind CSS and Supabase. Runs with ordinary Node.js; no Docker and no Vercel dependency.

## Run locally

```sh
npm install
npm run dev
```

Open http://localhost:3000. `.env.local` already contains the owner-supplied publishable Supabase configuration and is ignored by Git. Complete the remaining names from `.env.example` when connecting services. The site explicitly shows unavailable data/forms until those services and migrations exist; it does not invent meals or simulate successful sign-ins.

## Implemented

- Approved desktop/mobile visual identity, 3D artwork, reduced-motion support, keyboard navigation, area filters and coffee section.
- Public search, meal details, recurring places, coordinate map/directions, sharing, reporting, contact, about and community pages.
- Email OTP accounts, private profiles, contributor applications, draft editing, image processing, review submissions and feedback.
- Separate admin email/password + mandatory TOTP sign-in, a responsive editorial command center, contributor verification/suspension, approval/rejection/changes, archives, report/message queues, notification delivery totals, audit and security/settings.
- In-app area alerts and optional device Web Push with a leased delivery queue.
- SQL migrations, RLS/grants, strict validation, CSRF/origin protection, distributed limits, CAPTCHA hooks, nonce CSP, private media and redacted errors.

## Verify

**Release status: not ready.** See the [full QA audit](docs/QA-AUDIT-2026-09-14.md) for reproduced defects, test evidence and production blockers. Implemented code is not equivalent to verified live functionality.

```sh
npm run check
npx playwright install chromium firefox webkit
npm run test:e2e
npm audit
```

Tests use synthetic local fixtures. The PostgreSQL policy tests run through PGlite without a container. Hosted Supabase Auth/Storage and device notification acceptance must also be performed in staging after credentials are connected.

## Handover

- [Admin redesign, setup and test instructions](docs/ADMIN-HANDOVER.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Environment and Supabase setup](docs/ENVIRONMENT.md)
- [Database and migrations](docs/DATABASE.md)
- [Security boundaries](docs/SECURITY.md)
- [Hosting, domain and recovery](docs/DEPLOYMENT.md)
- [Contributing](docs/CONTRIBUTING.md)
- [Acceptance record](docs/QA.md)
- [Original engineering specification](docs/ENGINEERING-SPEC.md)

The owner has deferred the private GitHub repository, host and domain. Privileged credentials, migrations, production SMTP, Turnstile, VAPID keys, scheduled delivery, first admin, the real coffee profile, operator/legal details and live staging acceptance remain deployment setup. No remote project changes or purchases are included in local code authoring.
