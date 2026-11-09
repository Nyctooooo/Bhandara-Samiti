# Contributor flow

```
apply ──► draft (anyone with an application) ──► verified ──► submit ──► review ──► published
```

## What each step unlocks

| Account state | Can do | Cannot do |
|---|---|---|
| Signed in, no application | Apply | Save anything (a listing needs a contributor row) |
| Applied, pending | Keep up to **3 drafts**, add photos and evidence | Submit, confirm serving, mint approval links |
| Verified | Submit for review, edit when changes are requested | Publish — that stays with staff |
| Suspended / revoked | Sign in and read | Add or submit; existing public listings are archived |

The draft allowance is enforced in `public.save_bhandara` (migration
`202611100003`): an authenticated account without verification is refused once it
already holds three drafts. Anonymous callers are refused earlier, and a listing
row still requires a `public.contributors` application because of the foreign
key.

## Why drafts come before verification

Previously a new helper could save nothing until an owner approved them, which is
exactly where volunteers were lost. Drafting first means the work happens while
the application is in the queue, and the owner's decision only governs whether it
can be submitted.

## One-tap approval

The owner's page for a pending application mints a single-use link
(`/approve/<token>`, 14-day expiry). Approving marks the contributor verified and
notifies them; it grants no publishing rights, so a leaked link cannot publish
anything. See `docs/CONFIRMATIONS.md` for the sibling serving-confirmation links.

## Verified in a rolled-back transaction

Against the live database, with `request.jwt.claims` set to a pending applicant:

```
drafts created by pending helper: 3
fourth draft:      refused — You can keep up to three drafts before verification
submit:            refused — insufficient_privilege
confirm serving:   refused — insufficient_privilege
mint approval link: refused — insufficient_privilege
anonymous draft:   refused — insufficient_privilege
rows for helper:   {"n":3,"status":"draft"}
```

Nothing was left behind: the transaction rolled back.
