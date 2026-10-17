# Final public-view security gate — 17 October 2026 (IST)

**Migration review: PASS. Staging validation: PASS. Production security gate: pending approval and correction.** Nothing was committed, pushed or deployed during this gate. The scoped checkout is based on `f948dc0b11f5dc0d3c808cae6244ddfeb0c2a058`; remote `main` still points to that commit.

## Reviewed migration

`supabase/migrations/20261017035356_restrict_public_view_writes.sql` contains only a transaction, `REVOKE ALL PRIVILEGES` on `public.public_bhandaras` and `public.public_images` from `PUBLIC`, `anon`, and `authenticated`, and `GRANT SELECT` back to `anon` and `authenticated`. The existing explicit service-role ACL is untouched. No view replacement, data change, RLS/policy change, coordinate correction, authentication change or MFA change is included.

The reviewed file SHA-256 is `5712b5bd9c5e7b1c333eabf30ad8c7f8ca3d72d0c9e3a17037138c8f1dab31c1` (the CRLF working-file bytes used by the staging CLI). Git line-ending normalization can change that byte hash without changing SQL; compare the SQL and the staged diff before approval.

The repository's public-view consumers read them; contributor/staff changes use their existing base-table RPCs. No legitimate write dependency on these projections was found. Staging function source and ACL fingerprints remained identical after this migration.

## Staging execution

Supabase project `hlzoeboibwpkoslylidy` was independently identified as **bhandara tria**, `ACTIVE_HEALTHY`, PostgreSQL 17. The staging database already contained 23 migrations, including the deferred owner-location correction which is absent from the production release candidate. A temporary migration workspace contained those 23 existing versions and the exact new security migration; it was used only to validate/apply the security migration to staging. It was excluded from the release files and removed after validation.

Commands used with Supabase CLI 2.121.0 (temporary workspace abbreviated as `<stage-workspace>`):

```powershell
npx.cmd --yes supabase migration list --project-ref hlzoeboibwpkoslylidy --workdir '<stage-workspace>'
npx.cmd --yes supabase db push --dry-run --skip-vault --project-ref hlzoeboibwpkoslylidy --workdir '<stage-workspace>'
npx.cmd --yes supabase db push --yes --skip-vault --project-ref hlzoeboibwpkoslylidy --workdir '<stage-workspace>'
npx.cmd --yes supabase db push --dry-run --skip-vault --project-ref hlzoeboibwpkoslylidy --workdir '<stage-workspace>'
```

The initial dry run listed **only** `20261017035356_restrict_public_view_writes.sql`, no seeds and no roles. Application succeeded with its original version. Staging now records **24 migrations**, and the final dry run returned `upToDate: true`, `migrations: []`. No production push was executed.

## Staging results

| Check | Result |
|---|---|
| Before ACL on both views | `postgres`, `anon`, `authenticated`, `service_role`: `arwdDxtm` |
| After ACL on both views | `postgres`, `service_role`: `arwdDxtm`; `anon`, `authenticated`: `r`; no PUBLIC ACL or column grants |
| Effective privileges | SELECT true for both public roles on both views; INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN all false (28 denied privilege combinations) |
| Real database-role reads | `SET LOCAL ROLE anon` and `authenticated`: both views and `search_bhandaras()` executed successfully |
| Non-executing write plans | 12 INSERT/UPDATE/DELETE `EXPLAIN` checks, covering both public roles and both views, were denied; 6 listing-view checks returned permission denial `42501`, 6 image-view checks returned non-updatable-view `55000`. Effective image write privileges were independently false. No `ANALYZE` or listing/image DML was run. |
| Service role | View/base-table SELECT and search RPC executed successfully; its complete view privileges remained unchanged |
| Listing and image rows | 0 before and 0 after; whole-row digests both `d41d8cd98f00b204e9800998ecf8427e` |
| Public results | Expected 0 approved staging rows, 0 exposed coordinates |
| View definition fingerprints | Unchanged: listings `ef820ddc0e9c720b74665c211aeef6be`; images `68e7c2762af7d17deda0a11c58fd938e` |
| Public/private/storage RLS policies | Unchanged fingerprint `4acab0ee18152282106ace4e30c2fd9a` |
| Public/private function sources and ACLs | Unchanged fingerprint `c3396f917d69c6082e52f77789f2afa7` |

These were actual staging database-role/privilege tests through the Supabase management connection, not password/TOTP browser-session tests. Staging is empty, so populated view behavior was additionally tested with isolated local fixtures. Privileged production mutations were not attempted. A usage-limit failure in automatic approval review initially prevented one read-only privilege query; it succeeded on the next user-authorized continuation.

## Application and local security regression

**213 passed, 0 failed, 0 skipped**, across 16 focused Vitest suites. The 15 application suites (208 tests) cover public search/filter/domain behavior, details/images/public privacy, address-search URLs, staff/contributor guards, evidence access, listing saves and changed importer code. A new `public-view-permissions.test.ts` adds 5 isolated PGlite tests: approved-only coordinate-free listing/image reads; removal of all effective public writes and PUBLIC grants; actual denied listing INSERT/UPDATE/DELETE for each public role; unchanged fixture records, RLS, views, trusted function and service-role access. These local fixtures intentionally reproduce the excessive initial grants.

TypeScript passed. Lint passed with **0 errors, 0 warnings**. Production build passed. `git diff --check` passed. The Phase 3 browser evidence remains 3 local and 12 production read-only Chromium checks passed; those checks were not rerun in this focused gate. One public mutation E2E remains unexecuted on production by design. No real privileged password/TOTP test is claimed by this gate.

## Production observation and remaining blocker

Read-only production observation returned **61 stored listings, 58 approved/public listings, 0 public coordinates, 22 migrations**, and the unchanged status/coordinate digest `2fbfd7ef1c7752c67a52fcee83024b6b`. Migration `20261017035356` is not applied there. Both production views still grant `arwdDxtm` to `anon` and `authenticated`: **this remains a mandatory security blocker** until correction and independent verification.

This production command was a dry run only and listed the security migration alone:

```powershell
npx.cmd --yes supabase db push --dry-run --skip-vault --project-ref qzmfuawizagwhgumipgd --workdir 'C:\Coding\site bhandara\release-evidence-2026-10-15\release-preflight'
```

The scoped migration directory has 23 unique versions and **does not contain** `202610120001_owner_location_correction.sql`. No experimental boundary data, recovery files, environment files, package changes or credentials are included in the candidate. The changed source/test contents and exact release allowlist were reviewed; no credential values were found.

## Exact release scope and approval plan

Use only the scoped `release-preflight` repository, never a blanket stage from the original dirty root. All paths below are relative to that repository.

**Security commit — 3 files:**

- `supabase/migrations/20261017035356_restrict_public_view_writes.sql`
- `tests/public-view-permissions.test.ts`
- `docs/releases/2026-10-17-security-gate.md`

**Phase 3 application commit — 6 files:**

- `src/lib/server/data.ts`
- `src/app/bhandaras/[slug]/page.tsx`
- `src/components/finder.tsx`
- `scripts/import-dataset.mjs`
- `tests/public-listing-boundary.test.ts`
- `tests/finder-compact.test.ts`

After explicit approval:

1. Reconfirm remote main/base and the exact nine-file diff. Commit the security fix and application polish separately using explicit file paths; inspect staged diffs for each. Do not push yet, because pushing can trigger a deployment.
2. Reconfirm production ref `qzmfuawizagwhgumipgd`, its 22-migration history, current listing snapshot and a dry run containing only `20261017035356_restrict_public_view_writes.sql`. Apply that one migration with `--skip-vault` and no seeds/roles.
3. Independently verify effective public SELECT-only privileges on both views, no PUBLIC/column write grants, unchanged service-role ACL, unchanged view/RLS/function definitions and listing snapshot. Use read-only role/privilege checks on production; do not issue public mutation probes. Stop on any mismatch. Production should then record 23 migrations.
4. Push the two reviewed commits through the existing GitHub/Vercel workflow only after the database security gate passes. Verify deployment and public discovery/detail/address-search behavior, auth protection and unchanged listing data. Do not perform a production coordinate correction.

**Approval required:** applying the production security migration, creating/pushing the nine-file release commits and deploying the Phase 3 app. Until that approval and post-application verification, this report does not declare production security-complete.
