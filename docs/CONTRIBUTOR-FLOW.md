# Contributor flow

```
apply ──► draft (anyone with an application) ──► verified ──► submit ──┬─► published (location-verified photo)
                                                                       └─► review ──► published
```

## Location-verified publishing

The evidence step already records where a photo was taken and how far that is
from the listing pin. When a submission carries a photo that is **within 150 m of
the pin, with device accuracy under 100 m, captured in the last 6 hours, and not
a duplicate**, it publishes itself instead of waiting for a human
(`202611100004`).

- It proves *the photo was taken at the serving point recently*. It does not
  prove the photo shows a bhandara.
- Every automatic approval is written to `moderation_actions` with a **null
  actor** and the rule that matched, so the audit trail stays honest.
- The owner can switch the whole rule off in **Samiti HQ → Settings**. Submissions
  then always wait for review.
- No photo, an old photo, a far photo, or a duplicate all fall back to the normal
  queue — the photo is optional.

The rule lives in one place, `public.evidence_publishes_automatically(uuid)`, so
the review screen can tell the contributor *"Photo verified at 40 m — submitting
publishes this immediately"* without the page and the database ever disagreeing.

Verified against the live database in a rolled-back transaction:

```
photo 40 m away : status=approved approved_at=set audit_rows=1
photo 900 m away: status=pending  approved_at=null audit_rows=0
no photo        : status=pending  approved_at=null audit_rows=0
auto-verify off : status=pending  approved_at=null audit_rows=0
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
