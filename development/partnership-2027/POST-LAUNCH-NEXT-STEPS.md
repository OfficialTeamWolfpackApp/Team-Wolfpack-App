# Team Wolfpack 2027 — post-launch review and next release

## Production baseline
The enquiry-only release is live at commit 3ba2a3b030e7966ad2b22b9ff9d03517b2d658d2. GitHub Pages #1680 succeeded. Read-only production health check confirmed the sponsor hub, all four individual package pages (4 options each), 16 recognition catalogue previews, seven artwork references, homepage package navigation, and existing two sponsor / two supporter listings. Main contains PWA cache v34; the isolated installed-worker/offline test passed before publication. Individual user-device cache state has not been checked. No live writes or new production changes occurred during post-launch review.

## Operational scope now
The 2027 package pages collect manual enquiries only. Use the user's downloaded enquiry and email workflow. Administrators can review existing enquiries using existing permissions, prepare private agreement drafts, keep a private local ledger and prepare recognition proposals. Export private ledgers and store securely. Never treat browser drafts as issued certificates or verified bank receipts. Existing sponsor, supporter and badge records remain separate.

## Next development release — priority order
1. Secure online application submission: deploy the separately reviewed 2027 candidate in a non-production runtime, confirm genuine App Check through the deployed endpoint, verify actual staging rules and rate limits, preserve old function/export compatibility, test all package types. Keep production form gate disabled until approved. Staging Spark is currently free; a deployable cloud Functions environment and any paid billing require explicit authorization.
2. Private durable administrator agreements and audit trail: define a versioned schema separate from legacy paths, server-side validation and authenticated administrator writes, revision history and controlled status transitions. Keep approvals distinct from signatures and receipt confirmation. Test retention/deletion and restore with synthetic data.
3. Applicant tracking and secure association: use authenticated identity, never lookup by email alone; access controls, consent, minimal disclosure, auditable updates and revocation. 
4. Payment reconciliation: begin with verified manual receipts/refunds and audit trail; actual payment-provider integration is a separate approved scope and must never store card or bank details.
5. Recognition issuance and revocation: verify signed agreement and entitlement server-side, issue unique references, preserve old badges and roles, publish only consented minimal public details, test withdrawal and expiry.
6. Renewals: explicit agreement revisions and new term, admin-reviewed reminders, no automatic charges or binding renewals without separate consent.
7. Complete end-to-end non-production testing, release review, backup and explicitly approved production activation.

## Release boundaries
Do not merge the old development branch wholesale into main: main contains the selective published build. Keep development and test files out of future production release candidates. Preserve backup/rollback references; any later selective release must be based on current main, with a new tested manifest and approval. No billing, production Firebase configuration or automatic awards enabled by this document.


## Phase 12.1–12.2 development update
Owner reported 20:00 GMT genuine HTTP integration passed: actual staging App Check for each of 16 package submissions into the isolated demo database, rejection/rate limit and administrator access (exit 0). No deployed endpoint or production data changes.

`agreement-service.mjs` and `firebase-agreement-repository.mjs` implement a server-only staging candidate for one initial agreement per approved 2027 application, separate private RTDB path, explicit administrator allowlist plus trusted ID-token and App Check verifiers, optimistic revision checks, atomic per-record history, controlled status transitions and manually reviewed signature reference (not e-signature or legal verification). Terms are immutable after signing; renewal terms require a separate later design. No client-created record, actual signature, payment, role or public badge. Approval is read-checked at creation and signing, not atomic with the separate legacy application path; production integration needs a reviewed cross-record consistency/audit policy. Unit checks pass. Actual demo RTDB test uses synthetic auth/App Check, tests concurrent revisions, private read/write rules and recovery; Windows execution pending. No endpoint, browser integration, Firebase rules change, staging/production deployment or billing change.
