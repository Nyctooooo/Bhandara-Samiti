# Contributing

Use the owner’s private GitHub repository when it is created. Keep `main` protected; develop in `feature/*`, `fix/*` or `security/*` branches, with `develop` available for integration. No uncontrolled direct pushes to production.

Before a PR: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`, and `npm audit`. Use the local Next.js documentation in `node_modules/next/dist/docs` for this version’s behavior. Preserve Figma tokens/layouts and test 320px through 1920px.

Every new write must have strict validation, server authorization, database authorization, action-specific limits, failure states and negative tests. Do not reuse a service-role client for ordinary authenticated listing or moderation writes. Do not expose private columns through a public response. Changes to applied migrations must be new files.

Keep real personal data out of test fixtures. Never commit `.env.local`, browser storage state, tokens, traces from real signed-in sessions or database backups. The committed tests contain synthetic data only.

PR descriptions should explain the behavior change, affected authority boundary and validation. Obtain a second reviewer for auth/database changes and an independent security review before public launch. No CI automation is authorized to deploy or publish merely by merging a PR.
