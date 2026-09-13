# BHANDARA SAMITI

## Production Web Platform — Engineering Specification

### Project classification

Production-grade public web application with:

* Public Bhandara discovery website
* Verified Contributor Portal
* Private Admin Management System
* Secure authentication and authorization
* Bhandara submission/moderation workflow
* Reports and messages management
* Media/image management
* Search and filtering
* Location/map-ready architecture
* Analytics-ready architecture
* Audit logging
* Strong security controls
* Responsive/mobile-first implementation
* Production deployment readiness

### Maximum engineering budget

**USD $50,000**

This budget must include application development, backend development, database architecture, responsive implementation, testing, security hardening, documentation, deployment configuration, code review and final handover.

Any additional paid services, subscriptions, infrastructure plans, third-party APIs or scope changes must receive owner approval before purchase.

---

# 1. PROJECT OBJECTIVE

Build the complete production platform for **Bhandara Samiti** based on the already-approved UI/UX design.

The engineering team must NOT redesign the application unless a design element is technically impossible, inaccessible, insecure or fundamentally incompatible with responsive behavior.

The implementation must preserve the approved:

* branding
* typography
* colors
* spacing
* navigation hierarchy
* component styling
* page layouts
* visual identity
* interaction patterns

Where responsive adaptations are necessary, they must preserve the design language.

The finished platform must be:

* extremely responsive
* fast
* secure
* maintainable
* scalable
* accessible
* SEO-friendly
* mobile-first
* production-ready

---

# 2. HARD TECHNICAL REQUIREMENTS

## Required stack

Preferred architecture:

### Frontend

* Next.js
* React
* TypeScript
* Tailwind CSS
* Server Components where appropriate
* Client Components only where interactivity requires them

Use a currently supported production release of Next.js and maintain security patches during development.

### Backend

Use the Next.js server environment for backend functionality where appropriate.

Allowed architecture:

* Server Actions
* Route Handlers
* dedicated server modules
* Supabase server SDK
* controlled backend APIs

Do not expose privileged backend logic to the browser.

### Database

PostgreSQL.

Preferred managed provider:

**Supabase PostgreSQL**

### Authentication

Preferred:

**Supabase Auth**

Alternative providers require approval.

### Storage

Preferred:

**Supabase Storage**

Used for:

* Bhandara images
* contributor documents if implemented
* approved application assets requiring storage

### DNS / edge security

Preferred:

**Cloudflare**

### Production hosting

Preferred:

**Vercel**

Alternative production hosting requires approval.

---

# 3. ABSOLUTE INFRASTRUCTURE CONSTRAINT

## NO DOCKER

The project must not require:

* Docker
* Docker Desktop
* Docker Compose
* Kubernetes
* local containers
* container orchestration

The application must run locally with standard Node.js tooling.

Expected development workflow:

```bash
npm install
npm run dev
```

Production deployment must use managed infrastructure.

---

# 4. DEVELOPMENT AND REPOSITORY STRATEGY

The project will initially be developed locally on the owner's device.

All code must also be maintained inside a:

**PRIVATE GitHub repository**

Recommended branches:

```text
main
develop
feature/*
fix/*
security/*
```

`main` must always represent production-ready code.

Direct uncontrolled pushes to `main` are prohibited for team members.

Use pull requests and code review.

---

# 5. SECRET MANAGEMENT

Absolutely no credentials may be committed to Git.

Forbidden from repository:

```text
.env
.env.local
.env.production
private keys
database passwords
service-role keys
API secrets
admin credentials
access tokens
backup credentials
```

Provide:

```text
.env.example
```

containing variable names only.

Example:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
TURNSTILE_SECRET_KEY=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
```

Secret values must be stored in the appropriate hosting platform environment-variable system.

---

# 6. APPLICATION AREAS

The platform consists of three primary application areas.

```text
BHANDARA SAMITI
│
├── PUBLIC WEBSITE
│
├── CONTRIBUTOR PORTAL
│
└── ADMIN PORTAL
```

These must use the same underlying design system but different authorization rules.

---

# 7. PUBLIC WEBSITE

Public users do not need accounts.

Expected public modules include:

```text
/
├── home
├── bhandaras
├── bhandaras/[slug]
├── search
├── about
├── contact
├── report
├── privacy
├── terms
└── other approved UI pages
```

Implement all pages represented in the approved design.

---

# 8. PUBLIC BHANDARA DISCOVERY

Users must be able to browse approved Bhandaras.

Only approved/public records may appear.

Potential filtering architecture should support:

* city
* state
* locality
* date
* upcoming
* today
* category
* search query

The exact filters must follow the approved UI design.

URLs should be shareable where practical.

Example:

```text
/bhandaras
/bhandaras/hanuman-mandir-bhandara-delhi
```

Use human-readable slugs instead of exposing sequential database IDs wherever appropriate.

---

# 9. BHANDARA DETAIL PAGE

A public Bhandara record may include:

* title
* description
* organizer name where approved
* venue
* formatted address
* city
* state
* postal code
* latitude
* longitude
* start date
* start time
* end date
* end time
* food/details
* images
* verification/publication status
* directions/map link
* reporting option
* share option
* creation/publication metadata where appropriate

Sensitive contributor information must NOT be exposed publicly.

---

# 10. CONTRIBUTOR SYSTEM

Contributor access is restricted.

A contributor must have:

1. an authenticated user account
2. a corresponding contributor database record
3. verified contributor status

A Contributor ID alone must NEVER authenticate a person.

---

# 11. CONTRIBUTOR MODEL

Example conceptual model:

```text
contributors

id
auth_user_id
contributor_code
display_name
email
phone
status
verified_at
suspended_at
created_at
updated_at
```

Possible statuses:

```text
pending
verified
suspended
revoked
```

`contributor_code` should be unique.

Example:

```text
BHS-001284
```

Do not use that code as a password.

---

# 12. CONTRIBUTOR AUTHORIZATION

Every privileged contributor operation must validate authorization on the server.

Required sequence:

```text
User authenticated?
       ↓
Contributor record exists?
       ↓
Contributor is verified?
       ↓
Contributor is not suspended?
       ↓
Contributor owns requested resource?
       ↓
Requested action permitted?
       ↓
Perform operation
```

Never rely solely on frontend conditional rendering.

---

# 13. CONTRIBUTOR DASHBOARD

Suggested route architecture:

```text
/contributor
/contributor/login
/contributor/dashboard
/contributor/bhandaras
/contributor/bhandaras/new
/contributor/bhandaras/[id]
/contributor/bhandaras/[id]/edit
/contributor/requests
/contributor/profile
```

Dashboard should follow the supplied UI design.

Possible overview statistics:

* total Bhandaras
* drafts
* pending
* approved
* rejected
* changes requested

---

# 14. CONTRIBUTOR PERMISSIONS

Verified contributors may:

* create Bhandara drafts
* edit their own drafts
* submit Bhandaras for review
* upload approved media
* view their own submissions
* view approval status
* view rejection/request-change feedback
* update allowed profile fields

Contributors must NOT:

* approve submissions
* publish directly
* edit other contributors' entries
* view private admin notes
* access other contributors' private information
* see reports belonging to unrelated records
* grant themselves roles
* modify verification status
* access admin APIs
* delete audit records

---

# 15. BHANDARA MODERATION WORKFLOW

Mandatory workflow:

```text
DRAFT
  ↓
SUBMITTED
  ↓
PENDING REVIEW
  ↓
┌──────────────────────────┐
│      ADMIN DECISION      │
└──────────────────────────┘
       ↓       ↓       ↓
 APPROVED   CHANGES   REJECTED
              ↓
        contributor edits
              ↓
          resubmission
```

Only admin-approved records become publicly visible.

Contributor verification does NOT imply automatic publishing permission.

---

# 16. BHANDARA STATUS MODEL

Recommended statuses:

```text
draft
pending
changes_requested
approved
rejected
cancelled
archived
```

Status transitions must be controlled by server-side business rules.

A contributor must not be able to send:

```json
{
  "status": "approved"
}
```

and publish their own Bhandara.

The backend must explicitly reject unauthorized state transitions.

---

# 17. ADMIN SYSTEM

Admin access belongs only to authorized platform administrators.

Routes may include:

```text
/admin
/admin/login
/admin/dashboard

/admin/bhandaras
/admin/bhandaras/pending
/admin/bhandaras/approved
/admin/bhandaras/rejected

/admin/contributors
/admin/contributors/pending
/admin/contributors/verified
/admin/contributors/suspended

/admin/reports
/admin/messages
/admin/requests
/admin/audit-logs
/admin/settings
```

---

# 18. ADMIN PERMISSIONS

Authorized administrators may:

* review submissions
* approve submissions
* reject submissions
* request changes
* archive listings
* suspend contributors
* reinstate contributors
* verify contributors
* review reports
* manage messages
* resolve reports
* view audit activity
* access platform-level statistics
* moderate inappropriate content

High-impact administrative operations must be logged.

---

# 19. ADMIN ACCOUNT SECURITY

Admin security must be substantially stronger than contributor authentication.

Mandatory:

* secure authentication
* MFA enabled
* preferably WebAuthn/passkey/TOTP support
* no public admin registration
* protected sessions
* session expiry
* session revocation
* suspicious authentication logging

Admin role must be verified server-side.

It must never be determined using browser data such as:

```javascript
localStorage.role
```

or:

```javascript
user.role === "admin"
```

without server-side validation.

---

# 20. ROLE MODEL

Minimum roles:

```text
anonymous
authenticated
contributor
admin
```

If required later:

```text
moderator
super_admin
```

Avoid adding unnecessary roles.

---

# 21. AUTHORIZATION MATRIX

| Capability                | Public |   Contributor | Admin |
| ------------------------- | -----: | ------------: | ----: |
| Browse approved Bhandaras |    Yes |           Yes |   Yes |
| View Bhandara details     |    Yes |           Yes |   Yes |
| Send contact message      |    Yes |           Yes |   Yes |
| Report Bhandara           |    Yes |           Yes |   Yes |
| Create Bhandara           |     No | Verified only |   Yes |
| Edit own Bhandara         |     No |           Yes |   Yes |
| Edit others' Bhandaras    |     No |            No |   Yes |
| Publish                   |     No |            No |   Yes |
| Approve                   |     No |            No |   Yes |
| Reject                    |     No |            No |   Yes |
| Verify contributor        |     No |            No |   Yes |
| Suspend contributor       |     No |            No |   Yes |
| Read all messages         |     No |            No |   Yes |
| Read all reports          |     No |            No |   Yes |
| Access audit logs         |     No |            No |   Yes |

Enforce this on the backend/database.

---

# 22. DATABASE DESIGN

Database schema must be normalized appropriately and documented.

Minimum expected entities:

```text
profiles
contributors
bhandaras
bhandara_images
reports
contact_messages
moderation_actions
audit_logs
notifications
```

Additional normalized tables may be introduced where technically justified.

---

# 23. BHANDARA DATABASE MODEL

Example:

```text
bhandaras

id
contributor_id
slug
title
description

organizer_name

venue_name
address_line_1
address_line_2
locality
city
state
postal_code
country

latitude
longitude

start_date
start_time
end_date
end_time

status

admin_feedback
submitted_at
approved_at
approved_by

created_at
updated_at
```

Use appropriate PostgreSQL types.

Use constraints.

Use foreign keys.

Use indexes.

Use timestamps consistently.

---

# 24. DATABASE CONSTRAINTS

Database integrity must not depend only on application code.

Examples:

* unique contributor code
* unique/public slug rules
* foreign keys
* valid status constraints
* reasonable field length restrictions
* ownership relationships
* NOT NULL where applicable
* check constraints where appropriate

---

# 25. DATABASE SECURITY

If Supabase is used, Row Level Security must be intentionally configured.

Every exposed table must be reviewed.

Do not simply enable RLS and assume security is complete.

Configure both:

* PostgreSQL privileges/grants
* RLS policies

Test both allowed and denied access.

Privileged service-role credentials must remain server-side.

---

# 26. OBJECT-LEVEL AUTHORIZATION

Protection against IDOR/BOLA is mandatory.

Example attack that must fail:

Contributor owns:

```text
/bhandaras/1001
```

They manually request:

```text
/bhandaras/1002
```

where `1002` belongs to another contributor.

Expected response:

```text
403 Forbidden
```

or non-disclosing equivalent.

Changing an ID in:

* URL
* request body
* query parameter
* API request
* browser developer tools

must never bypass ownership enforcement.

---

# 27. MASS ASSIGNMENT PROTECTION

Never blindly spread request input into database updates.

Forbidden pattern:

```typescript
update(requestBody)
```

Use explicit field allowlists.

Example conceptually:

```typescript
const allowed = {
  title,
  description,
  venue,
  startDate
}
```

Sensitive properties such as:

```text
role
status
approved_by
verified_at
is_admin
contributor_id
owner_id
```

must not be user-controlled unless explicitly permitted.

---

# 28. INPUT VALIDATION

All external input must be validated server-side.

Preferred validation library:

**Zod**

Validate:

* type
* required/optional state
* minimum length
* maximum length
* enum values
* valid UUID/identifier
* dates
* URLs
* image limits
* phone format where relevant
* email format
* coordinate ranges

Client validation may additionally improve UX, but server validation is mandatory.

---

# 29. SQL INJECTION PROTECTION

Use:

* ORM/query builder protections where applicable
* Supabase parameter handling
* PostgreSQL parameterized queries

Never concatenate user input into raw SQL.

---

# 30. XSS PROTECTION

User-supplied content must never become executable HTML.

Avoid:

```text
dangerouslySetInnerHTML
```

unless absolutely necessary and sanitized using an approved sanitizer.

Descriptions should default to safe plain text or controlled structured content.

---

# 31. CSRF

Authentication architecture must be reviewed for CSRF exposure.

State-changing operations using cookies must implement appropriate protections according to the chosen authentication mechanism.

Use correct:

* SameSite settings
* origin checking
* CSRF tokens where applicable

---

# 32. SESSION SECURITY

Authentication/session cookies must use appropriate configuration:

```text
HttpOnly
Secure
SameSite
```

where technically applicable.

Sensitive session material must not be unnecessarily stored in localStorage.

---

# 33. RATE LIMITING

Implement layered rate limiting.

High-priority endpoints:

```text
login
password reset
OTP
contact
report submission
search
image upload
Bhandara submission
admin authentication
```

Rate limits must be tuned per endpoint.

Avoid one global limit that damages legitimate users.

---

# 34. BOT / ABUSE PROTECTION

Use Cloudflare Turnstile or equivalent where abuse risk warrants it.

Candidate forms:

* contact form
* report form
* login after suspicious attempts
* account recovery
* public submission endpoints if any

Do not degrade normal UX unnecessarily.

---

# 35. WAF / EDGE PROTECTION

Place production traffic behind Cloudflare where practical.

Configure:

* HTTPS
* WAF
* rate limiting
* bot controls as appropriate
* security rules
* DNS protection
* caching strategy

Rate limiting should particularly protect authentication and API resources from brute force and resource exhaustion.

---

# 36. SECURITY HEADERS

Production responses must be reviewed for appropriate headers including:

```text
Content-Security-Policy
Strict-Transport-Security
X-Content-Type-Options
Referrer-Policy
Permissions-Policy
```

Control framing using CSP `frame-ancestors` where appropriate.

Avoid obsolete/insecure header configurations.

---

# 37. CONTENT SECURITY POLICY

Implement a meaningful CSP.

Do not use an effectively useless policy with unrestricted:

```text
*
unsafe-eval
```

unless a specific dependency absolutely requires an exception and the exception is documented.

---

# 38. CORS

Do not configure:

```text
Access-Control-Allow-Origin: *
```

on sensitive authenticated APIs.

CORS rules must reflect actual application requirements.

---

# 39. FILE UPLOAD SECURITY

Images require strict processing.

Validate:

* actual MIME type
* file extension
* maximum file size
* maximum number of images
* image dimensions where appropriate

Allow only approved formats.

Example:

```text
JPEG
PNG
WebP
AVIF
```

depending on implementation.

Reject:

* executable files
* HTML
* JS
* SVG unless specifically secured
* PHP
* shell files
* disguised MIME types

Generate randomized object names.

Never trust the original filename.

---

# 40. IMAGE PRIVACY

Do not unintentionally expose:

* private contributor documents
* internal verification files
* admin-only media

Use appropriate private/public storage buckets.

Signed URLs may be used for private resources.

---

# 41. REPORTING SYSTEM

Public users should be able to report a Bhandara.

Possible report reasons:

```text
incorrect information
incorrect date/time
incorrect location
duplicate
event cancelled
fake listing
inappropriate content
other
```

Example schema:

```text
reports

id
bhandara_id
reporter_name
reporter_email
reason
details
status
created_at
resolved_at
resolved_by
```

Possible statuses:

```text
open
reviewing
resolved
dismissed
```

---

# 42. CONTACT/MESSAGE SYSTEM

Contact messages must be separate from reports.

Example:

```text
contact_messages

id
name
email
phone
subject
message
status
created_at
read_at
resolved_at
```

Admin must be able to:

* view
* mark read
* mark unresolved/resolved
* optionally archive

---

# 43. AUDIT LOGGING

Create immutable-style application audit logging for sensitive actions.

Examples:

```text
CONTRIBUTOR_LOGIN
CONTRIBUTOR_CREATED_BHANDARA
CONTRIBUTOR_UPDATED_BHANDARA
CONTRIBUTOR_SUBMITTED_BHANDARA

ADMIN_LOGIN
ADMIN_APPROVED_BHANDARA
ADMIN_REJECTED_BHANDARA
ADMIN_REQUESTED_CHANGES

CONTRIBUTOR_VERIFIED
CONTRIBUTOR_SUSPENDED
CONTRIBUTOR_REINSTATED

REPORT_RESOLVED
MESSAGE_RESOLVED
```

Audit structure:

```text
audit_logs

id
actor_id
actor_role
action
resource_type
resource_id
metadata
created_at
```

Sensitive information must not be indiscriminately dumped into metadata.

---

# 44. APPLICATION LOGGING

Production logs must be useful for debugging/security without leaking secrets.

Never log:

* passwords
* session tokens
* service-role keys
* API secrets
* complete authentication tokens

PII logging should be minimized.

---

# 45. RESPONSIVENESS REQUIREMENT

The public site, contributor portal and admin portal must all be **genuinely responsive**.

Do not merely shrink the desktop interface.

Required test widths include approximately:

```text
320px
360px
375px
390px
414px
430px
768px
1024px
1280px
1440px
1920px
```

Additionally test fluid widths between breakpoints.

---

# 46. MOBILE-FIRST UX

Every feature must remain usable on touch devices.

Pay special attention to:

* navigation
* search
* filters
* forms
* dropdowns
* tables
* modals
* drawers
* date selectors
* image uploads
* admin actions
* contributor submissions

Minimum touch-target sizing must meet accepted accessibility practice.

---

# 47. RESPONSIVE ADMIN TABLES

Large tables should not simply overflow unusably.

Transform desktop structures into mobile-appropriate layouts where necessary.

Example:

Desktop:

```text
ID | Name | Contributor | Date | Status | Actions
```

Mobile:

```text
┌─────────────────────────────┐
│ Hanuman Mandir Bhandara     │
│ Contributor: BHS-1034       │
│ 21 September                │
│ Pending                     │
│                             │
│ View                  •••   │
└─────────────────────────────┘
```

---

# 48. ACCESSIBILITY

Target WCAG 2.2 AA where reasonably applicable.

Implement:

* semantic HTML
* heading hierarchy
* keyboard navigation
* visible focus states
* accessible labels
* alt text
* form errors associated with fields
* sufficient contrast
* proper buttons versus links
* ARIA only when appropriate

Do not use ARIA as a replacement for correct semantic elements.

---

# 49. PERFORMANCE

Performance must be treated as an engineering requirement.

Optimize:

* JavaScript bundle size
* image delivery
* fonts
* dynamic imports
* caching
* server rendering
* database queries

Avoid unnecessary client-side JavaScript.

Use Next.js image optimization appropriately.

---

# 50. SEO

Public Bhandara pages must support:

* semantic titles
* meta descriptions
* canonical URLs
* Open Graph metadata
* Twitter/social cards where required
* sitemap
* robots.txt
* structured URLs
* appropriate Schema.org structured data where useful

Admin/contributor pages must not be indexed.

---

# 51. ERROR HANDLING

Create proper user-facing error states.

Examples:

```text
404
403
500
network failure
upload failure
validation failure
session expiration
empty states
no search results
```

Do not expose internal stack traces in production.

---

# 52. LOADING STATES

Interactive operations must communicate state.

Use:

* loading indicators
* skeletons
* disabled submit buttons
* success confirmation
* failure messages

Prevent accidental double submissions.

---

# 53. DUPLICATE REQUEST PROTECTION

Critical operations should be designed to prevent repeated actions caused by:

* double click
* browser retry
* network retry

Consider idempotency where appropriate.

---

# 54. SEARCH

Search architecture must handle reasonable growth.

Initial implementation can use PostgreSQL indexing/search where sufficient.

Do not introduce Elasticsearch/Algolia unless justified by actual requirements.

Avoid unnecessary infrastructure complexity.

---

# 55. PAGINATION

Do not return entire large datasets.

Implement pagination for:

* Bhandaras
* contributors
* reports
* messages
* audit logs
* admin lists

Prefer cursor-based pagination where appropriate.

---

# 56. DATABASE INDEXING

Database engineer must review indexes for commonly queried fields.

Candidates include:

```text
status
contributor_id
city
state
start_date
created_at
slug
```

Avoid unnecessary indexes.

Review query plans on important queries before production.

---

# 57. TIMEZONE HANDLING

Store timestamps consistently, preferably UTC.

Display dates/times according to application/business timezone requirements.

Avoid ambiguous timestamp handling.

---

# 58. DESTRUCTIVE ADMIN ACTIONS

High-risk actions must require clear confirmation.

Examples:

* suspend contributor
* delete/archive listing
* revoke verification

Avoid irreversible deletion unless business requirements demand it.

Prefer soft deletion/archive where appropriate.

---

# 59. ADMIN UI SECURITY

Hiding an admin button is NOT authorization.

This:

```tsx
{isAdmin && <DeleteButton />}
```

is only presentation logic.

The corresponding backend endpoint must separately verify admin permission.

---

# 60. API DESIGN

Keep backend APIs organized and documented.

Possible conceptual endpoints:

```text
GET    /api/bhandaras
GET    /api/bhandaras/:id

POST   /api/contributor/bhandaras
PATCH  /api/contributor/bhandaras/:id
POST   /api/contributor/bhandaras/:id/submit

GET    /api/admin/bhandaras
POST   /api/admin/bhandaras/:id/approve
POST   /api/admin/bhandaras/:id/reject
POST   /api/admin/bhandaras/:id/request-changes
```

Actual implementation may use Server Actions where appropriate.

Regardless of transport, authorization requirements remain identical.

---

# 61. API RESPONSE SECURITY

Only return required fields.

Do not expose internal properties such as:

```text
database role
admin notes
private contributor details
service identifiers
verification documents
internal moderation metadata
```

through public responses.

---

# 62. SECURITY BASELINE

Engineering decisions should be reviewed against:

* OWASP Top 10
* OWASP API Security Top 10
* applicable OWASP ASVS controls
* framework security recommendations
* database/provider security recommendations

No team member may describe the application as "unhackable."

The engineering objective is defense-in-depth and risk reduction.

---

# 63. DEPENDENCY SECURITY

Use the minimum reasonable number of third-party dependencies.

Requirements:

```bash
npm audit
```

plus appropriate security/dependency tooling.

Lock dependency versions using the repository lockfile.

Security advisories affecting production dependencies must be resolved before final acceptance.

---

# 64. AUTOMATED TESTING

Required test categories:

### Unit tests

Important:

* validation
* permission helpers
* business logic
* status transitions

### Integration tests

Test:

* authentication
* contributor creation flow
* Bhandara submission
* moderation
* reports
* database access rules

### End-to-end tests

Recommended:

Playwright.

Test critical user journeys.

---

# 65. AUTHORIZATION TESTING

Explicit negative testing is mandatory.

Examples:

```text
anonymous user tries contributor API
→ denied

unverified contributor creates Bhandara
→ denied

contributor edits another contributor's Bhandara
→ denied

contributor attempts approval
→ denied

non-admin accesses /admin
→ denied

modified request submits admin-only field
→ ignored/rejected
```

Tests must verify both successful AND denied behavior.

---

# 66. RLS TESTING

Where Supabase RLS is used, create dedicated tests ensuring policies actually deny unauthorized operations.

Do not consider an RLS policy complete without testing:

```text
SELECT
INSERT
UPDATE
DELETE
```

for relevant roles.

---

# 67. SECURITY TESTING

Before production acceptance, perform:

* dependency scan
* authentication review
* authorization review
* IDOR/BOLA testing
* XSS testing
* SQL injection checks
* file upload abuse testing
* rate-limit testing
* session handling review
* CSRF review
* security header review
* privilege escalation attempts
* direct API manipulation

A separate security reviewer is strongly preferred over having only the original developer assess their own code.

---

# 68. RESPONSIVE QA

QA must test real interaction, not screenshots only.

Test:

* Android Chrome
* iPhone Safari
* desktop Chrome
* desktop Firefox
* desktop Safari where available
* Edge

Ensure forms remain usable with mobile keyboards.

---

# 69. BROWSER SUPPORT

Support modern maintained versions of major browsers.

Do not spend significant engineering resources supporting obsolete browsers unless explicitly requested.

---

# 70. CODE QUALITY

TypeScript must run in strict mode unless an exception is documented.

Avoid widespread:

```typescript
any
```

Code must be:

* modular
* typed
* reusable
* understandable
* documented where necessary

Avoid giant 1000+ line components.

---

# 71. COMPONENT ARCHITECTURE

Example organization:

```text
src/
├── app/
│   ├── (public)/
│   ├── contributor/
│   ├── admin/
│   └── api/
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── bhandara/
│   ├── contributor/
│   ├── admin/
│   └── forms/
│
├── lib/
│   ├── auth/
│   ├── database/
│   ├── security/
│   ├── validation/
│   └── permissions/
│
├── types/
├── hooks/
└── utils/
```

Final organization may vary but must preserve clear responsibilities.

---

# 72. DESIGN SYSTEM

Extract reusable primitives from the approved UI.

Examples:

* Button
* Input
* Textarea
* Select
* Modal
* Drawer
* Card
* Badge
* Alert
* Tabs
* Table
* Pagination
* Toast
* EmptyState
* LoadingState
* FormField

Avoid duplicating near-identical components across pages.

---

# 73. DOCUMENTATION

Project handover must include:

```text
README.md
ARCHITECTURE.md
SECURITY.md
DEPLOYMENT.md
DATABASE.md
ENVIRONMENT.md
CONTRIBUTING.md
```

Documentation must cover:

* installation
* development
* environment variables
* database setup
* migrations
* authentication
* authorization
* RLS
* deployment
* backups
* maintenance
* security assumptions

---

# 74. DATABASE MIGRATIONS

All schema changes must be reproducible.

Do not manually modify production database tables without corresponding migration files.

Migrations must be stored in Git.

---

# 75. DEVELOPMENT ENVIRONMENTS

Maintain clear separation between:

```text
local
preview/staging
production
```

Production data must not casually be copied to local developer machines.

---

# 76. GITHUB SECURITY

Repository must be private.

Recommended configuration:

* branch protection
* pull-request reviews
* secret scanning
* dependency alerts
* automated checks
* no force pushes to production branch

No developer should share repository credentials.

---

# 77. DEPLOYMENT MODEL

Final architecture:

```text
Developer machines
        │
        ▼
Private GitHub
        │
        ▼
Vercel
        │
        ▼
Next.js application
        │
        ├──────── Supabase Auth
        │
        ├──────── PostgreSQL
        │
        └──────── Object Storage

Internet
        │
        ▼
Cloudflare
        │
        ▼
Application
```

No Docker.

---

# 78. DOMAIN

Production custom domain will be connected after application acceptance.

DNS should preferably be managed using Cloudflare.

Force HTTPS.

HTTP must redirect to HTTPS.

---

# 79. BACKUPS

Production database must have an appropriate backup strategy.

Document:

* backup frequency
* retention
* restore process
* responsible owner

A backup that has never been tested for restore should not be considered sufficient.

---

# 80. MONITORING

Production architecture should support:

* uptime monitoring
* application error monitoring
* authentication anomalies
* server errors
* failed API operations
* database health

Avoid excessive surveillance of normal users.

---

# 81. PRIVACY

Collect only data necessary for the application.

Contributor/private data must not become public by accident.

Implement an appropriate privacy policy before production launch.

---

# 82. ANALYTICS

If analytics are implemented, use a privacy-conscious solution.

Do not block launch on unnecessarily complex analytics.

Admin statistics may initially derive from application/database data.

---

# 83. TARGET QUALITY STANDARD

This is not a prototype.

Do not deliver:

* hardcoded fake production data
* insecure mock authentication
* unfinished placeholder APIs
* `TODO` security logic
* passwords inside source code
* direct database admin keys in frontend code
* broken responsive layouts
* untested admin operations

The final release must be genuinely production-ready.

---

# 84. ENGINEERING MILESTONES

Use milestone-based delivery rather than paying purely for "percentage completed."

## Milestone A — Architecture

Deliver:

* repository
* project structure
* technical architecture
* database ERD
* authorization model
* environment strategy
* security design

## Milestone B — Public frontend

Deliver:

* approved public UI
* responsive implementation
* public navigation
* Bhandara listings/details
* search/filter UI
* forms

## Milestone C — Authentication and Contributor Portal

Deliver:

* authentication
* contributor verification logic
* dashboard
* Bhandara creation/editing
* status management
* uploads

## Milestone D — Admin Portal

Deliver:

* admin authentication
* contributor management
* moderation
* reports
* messages
* audit system

## Milestone E — Security hardening

Deliver:

* RLS
* authorization review
* rate limits
* security headers
* bot protection
* upload security
* logging/security review

## Milestone F — QA

Deliver:

* responsive QA
* browser testing
* automated tests
* bug resolution
* accessibility review
* performance review

## Milestone G — Production readiness

Deliver:

* GitHub configuration
* deployment configuration
* environment documentation
* backups
* monitoring
* final documentation
* final code review

---

# 85. SUGGESTED $50,000 BUDGET CONTROL

Treat the following as owner-side budgeting guidance rather than mandatory developer invoices.

Suggested allocation:

### UI implementation and frontend

Approximately **$10,000**

### Backend/database/authentication

Approximately **$11,000**

### Contributor + admin systems

Approximately **$9,000**

### Security engineering

Approximately **$6,000**

### QA / automated testing / accessibility

Approximately **$5,000**

### DevOps / deployment / monitoring / documentation

Approximately **$3,000**

### Independent security review / penetration testing

Approximately **$4,000**

### Contingency

Approximately **$2,000**

Total:

**$50,000**

Budget should be milestone-controlled.

Do not release the entire budget upfront.

---

# 86. TEAM EXPECTATION

For this budget, preferred responsibilities include:

* senior/full-stack engineer
* frontend engineer
* backend/database engineer
* QA engineer
* security reviewer

One highly experienced engineer may cover multiple responsibilities, but independent QA/security review is preferred.

---

# 87. SECURITY REVIEW INDEPENDENCE

The developer who created authentication/authorization should ideally not be the only person responsible for declaring it secure.

Allocate budget for independent review.

---

# 88. PERFORMANCE ACCEPTANCE

Public pages should target strong Core Web Vitals and Lighthouse results without sacrificing functionality.

Avoid setting arbitrary perfect scores as contractual requirements.

Prioritize:

* actual user performance
* low JS overhead
* optimized images
* fast navigation
* fast server response
* stable layout

---

# 89. FRONTEND ACCEPTANCE

A page is NOT complete merely because it visually resembles Figma on desktop.

It must also support:

* all intended screen sizes
* keyboard
* touch
* loading state
* empty state
* error state
* validation
* disabled state
* long content
* unexpected content

---

# 90. SECURITY ACCEPTANCE

Project cannot be marked complete if any of these are present:

* service-role secret exposed client-side
* hardcoded admin credentials
* contributor can modify another contributor's object
* public user can perform contributor operation
* contributor can perform admin action
* unauthorized database rows accessible
* arbitrary executable uploads
* unrestricted sensitive APIs
* secrets committed to Git
* serious known dependency vulnerability

---

# 91. FINAL HANDOVER REQUIREMENTS

At completion, owner receives:

```text
Complete source code
Private GitHub repository ownership/access
Database ownership/access
Hosting ownership/access
DNS/Cloudflare ownership/access
Production environment configuration
Database migrations
Documentation
Testing suite
Architecture documentation
Security documentation
Deployment documentation
Backup documentation
```

No critical component should remain under the personal account of a contractor.

---

# 92. OWNERSHIP

All custom source code, schema designs, migrations, documentation and project-specific assets created under the project must be delivered to the project owner subject to the agreed contract.

Developers must not intentionally introduce:

* hidden backdoors
* undisclosed accounts
* secret administrator users
* remote-access mechanisms
* undocumented credentials

---

# 93. CREDENTIAL HANDOVER

At final handover:

* rotate sensitive credentials where appropriate
* remove unnecessary developer access
* remove temporary accounts
* review GitHub collaborators
* review Supabase permissions
* review hosting permissions
* review Cloudflare permissions
* review database access

---

# 94. FINAL SECURITY PRINCIPLE

Assume every request arriving from a browser may be malicious.

Never trust:

```text
URL parameters
hidden form fields
localStorage
JavaScript state
user-provided IDs
user-provided roles
request bodies
uploaded filenames
frontend validation
```

Authorize and validate everything on trusted server/database boundaries.

---

# 95. PRIORITY ORDER

If engineering trade-offs arise, use this priority:

```text
1. Security
2. Data integrity
3. Correct functionality
4. Accessibility
5. Responsive usability
6. Performance
7. Maintainability
8. Visual pixel accuracy
```

Visual design is important, but never weaken security to reproduce a visual interaction.

---

# 96. FINAL PROJECT ARCHITECTURE

```text
                         INTERNET
                            │
                            ▼
                 ┌────────────────────┐
                 │     CLOUDFLARE     │
                 │                    │
                 │ DNS                │
                 │ HTTPS              │
                 │ WAF                │
                 │ Rate Limiting      │
                 │ Abuse Protection   │
                 └─────────┬──────────┘
                           │
                           ▼
                 ┌────────────────────┐
                 │       VERCEL       │
                 │                    │
                 │      NEXT.JS       │
                 └─────────┬──────────┘
                           │
             ┌─────────────┼─────────────┐
             │             │             │
             ▼             ▼             ▼
        PUBLIC SITE   CONTRIBUTOR      ADMIN
                         PORTAL         PORTAL
             │             │             │
             └─────────────┼─────────────┘
                           │
                  SERVER AUTHORIZATION
                           │
                  SERVER VALIDATION
                           │
                           ▼
                 ┌────────────────────┐
                 │      SUPABASE      │
                 │                    │
                 │ Authentication     │
                 │ PostgreSQL         │
                 │ RLS                │
                 │ Storage            │
                 │ Backups            │
                 └────────────────────┘
```

---

# 97. PRIMARY ENGINEERING DIRECTIVE

Build Bhandara Samiti as a secure production platform, not as a demonstration project.

The frontend must precisely implement the supplied UI/UX and be highly responsive.

The backend must operate on zero-trust principles for client input.

Verified contributors may create and manage only their permitted Bhandara submissions.

Contributors cannot directly publish.

Administrators control approval, moderation, contributor verification, reports and messages.

All sensitive authorization must happen server-side and, where appropriate, again at the PostgreSQL/RLS layer.

Security controls must follow defense-in-depth principles.

Use managed production infrastructure.

Do not use Docker anywhere in the required project workflow.

The source repository must remain private.

The final system must remain maintainable by another competent engineering team after handover.

---

# 98. DEFINITION OF DONE

The project is considered complete only when:

* all approved UI/UX screens are implemented
* mobile/tablet/desktop behavior is complete
* public Bhandara functionality works
* contributor authentication works
* contributor verification works
* contributor CRUD permissions work
* moderation workflow works
* admin dashboard works
* report system works
* contact/message system works
* media upload works securely
* authorization is tested
* database RLS/grants are tested
* major security controls are implemented
* automated tests pass
* responsive QA passes
* security review is completed
* production build succeeds
* documentation is complete
* repository is under owner control
* deployment configuration is ready
* no Docker dependency exists
* no known critical security defects remain
* final credentials and ownership are transferred to the project owner
