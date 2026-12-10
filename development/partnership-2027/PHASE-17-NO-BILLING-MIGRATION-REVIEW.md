# Phase 17 — No-billing migration review
10 December 2026 (UK). Production remains NO-GO. No billing, deployment or IAM grants authorized by this document.

## Confirmed staging checkpoint
Owner reports European staging RTDB instance team-wolfpack-2027-staging-default-rtdb, API-only rules deployed successfully; six unauthenticated REST reads denied. Dedicated keyless-intended service identity created, candidate bound in 54cc7ec; Node 22 locked installation and 25 route unit checks pass. No new IAM roles granted in these steps. BillingEnabled=False. Hosted API and submission gates remain closed. Live authenticated direct-access and deployed server behavior are not proven by these checks.

## Legacy cutover inventory
Reviewed published baseline 3ba2a3b030e7966ad2b22b9ff9d03517b2d658d2, admin-sponsorship-enquiries.html:
- line 200: direct onValue read of entire sponsorshipApplications root. Replace with bounded authenticated admin list/detail API for 2027 records; explicitly preserve access to historical records through a separately reviewed legacy workflow.
- line 126: direct set of status. Replace with versioned audited application review API, reload on conflict; terminal approved/declined decisions are not equivalent to legacy freely editable statuses. Do not silently map completed to signed/paid.
- line 164: direct remove of application root. No equivalent deletion API is authorized. Remove this control from new 2027 management workflow; define separate retention/correction process before any historical deletion.
- lines 78–85: local agreement download; keep distinction between private draft and durable approved/signed server record.
- line 10: client administrator allowlist is UI-only, not a security boundary. New API must derive access from verified server identity.
- Existing ledger and legacy profile/badge records are outside this cutover. No automatic import or migration.
- Existing public enquiry-only workflow stays available; no online submission gate changes.

## Production cutover sequencing
1. Keep current main, PWA caches, legacy rules and existing live app unchanged.
2. Prepare a separate candidate on development branch with closed API transport and replacement navigation. Do not publish a nonfunctional replacement to production.
3. Hosted staging requires separate billing approval or a separately authorized alternative backend architecture. Do not work around security rules by enabling raw client writes. Confirm minimal IAM, secret scope, deployed identity, actual Auth/App Check, direct client denial, rate limits and all workflows using synthetic records.
4. Resolve cross-record consistency, retention, legacy-path behavior and backup/recovery scope. Fresh production rules comparison and selective release manifest are mandatory.
5. Approve coordinated UI/rules/API release and rollback plan separately; do not merge development wholesale or remove legacy data. Existing manual enquiries are the supported production workflow until that approval.

## Decision
GO for offline migration preparation and staging UI closed-gate checks. NO-GO for cloud Functions deployment while billing is disabled, IAM grant changes without reviewed need, API activation or production migration. No live records accessed by this review.
