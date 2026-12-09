# Team Wolfpack 2027 — Phase 12 release review (9 December 2026)
## Decision
**GO for isolated integrated testing only. NO-GO for production activation.**
The existing enquiry-only GitHub Pages release remains unchanged. The development branch is not a production release.
## Evidence
Owner supplied exit-0 Windows emulator logs for genuine staging App Check + local HTTP (20:00), agreement storage (21:21), applicant tracking (21:26), financial records (22:07), recognition (22:44) and renewal offers (23:11), all GMT. Genuine App Check was separately verified using Google public keys; the later administrator/owner test identities are synthetic. The final test exercises the six server candidates together for all 16 package IDs through loopback HTTP and demo RTDB. Final actual emulator result is pending.
## Release blockers (not covered by passing local or isolated tests)
- No deployed 2027 submission endpoint, authenticated admin/owner HTTP endpoints or production UI wiring. Review real SDK bindings, identity revocation, secrets, origin controls, abuse limits and error handling. Actual staging end-to-end Auth/App Check/rules verification required.
- Staging Spark hosting probe is not a deployable Functions runtime; no paid plan, billing or function deployment authorized.
- Cross-record eligibility checks are reads outside individual transactions. Define and test atomic consistency or reconciliation across application decisions, agreement state, settlement, recognition visibility and renewal approval. Legacy rules and functions must be reviewed in context before any production change.
- Financial candidate stores manual GBP records only, not payments; 1,000 global record limit, refund/cancellation/end-of-term reconciliation, retention and disaster recovery need review.
- Recognition is a private certificate record and consented minimal read projection only; actual profile badge integration, public lookup and revocation/expiry handling are not deployed. No automatic roles or awards.
- Renewals stop at approved_pending_activation; new term agreement/ledger/recognition IDs, renewal chaining, cancellation/reoffer, consent, pricing and multi-year migration are unresolved. No messages or automatic payments.
- Review migration/backups, privacy and access controls, representative legacy-data compatibility and rollback/recovery rehearsal. Never copy the demo rules into production.
## Release procedure
1. Record isolated final test result, then resolve blockers in a dedicated development/staging candidate.
2. Verify staged UI and server integrations on non-production synthetic records; review pricing, consent and entitlement policies with owner.
3. Prepare a new selective release based on current production, exact file manifest, independent regression tests and scoped rollback. Do not merge the development branch wholesale.
4. Obtain explicit approval for any billing, Firebase deployment, migration or production activation. Existing approved enquiry-only release remains the baseline until then.
