# Phase 14.8 — Controlled deployment and launch review
Date: 10 December 2026 (UK). Review disposition: complete; production activation NO-GO.

## Verified evidence
- Existing enquiry-only production release: 3ba2a3b030e7966ad2b22b9ff9d03517b2d658d2. Read-only GitHub comparison confirms main identical to that commit; backup/pre-2027-sponsorship-20261209 identical to 05d7625240687399ae24a2358c5cca71b1997aec; rollback/2027-sponsorship-enquiry-only identical to deec11bb643db1e5bcd47c8643d50fd5a2518069.
- Owner-reported Phase 12 and 13 isolated workflows, Phase 14.2–14.5 runtime/admin/account/security tests passed, including 25 API routes and 16 package types. Phase 14.7 exit 0: genuine staging ID tokens, App Check and current account lookup; all 16 synthetic submissions and integrated signed agreement, manual verified receipt, successor recognition and owner revocation through local loopback and strict demo RTDB rules. No deployed cloud endpoint or staging database writes.
- Owner-reported encrypted read-only production RTDB export verified and reopened offline. Actual badge/profile roots confirmed by presence only. No Auth, Storage or Functions backup or restore performed. Keep backup and passphrase private and separate.
- Only the approved 26-file enquiry-only release is authorized for production. Financial records are manual, not payment processing.

## Outstanding launch gates
1. Build reproducible Node 22 package with pinned transitive lockfile; execute under Node 22, verify SDK imports and deployment configuration. Prior local tests ran Node 24.
2. Verify actual staging database instance, scoped service account/IAM, secret configuration and origin guards; deploy only after separate owner authorization. Runtime, API and public submission gates default off. No production credentials or secrets in repository.
3. Connect real Firebase Auth and App Check browser sessions to approved staging API, replacing synthetic preview selectors; exercise actual deployed runtime parser, SDK verification, expiry/revocation, desktop/mobile flow and failure handling.
4. Compare current production rules privately, merge only reviewed compatible changes. Existing legacy administrator raw reads/writes must have a compatible replacement before stricter API-only rules; preserve existing profiles, badges, roles and historical sponsor data. Review cross-path consistency, broad-root term transaction scalability, reconciliation and retention.
5. Review Auth/Storage/Functions backup scope, current RTDB backup freshness, selective release manifest based on current main, recovery procedure and staged rollback. Do not merge development wholesale.
6. Separate explicit production approval before any production rules, Functions, online submissions, profile writes or recognition activation. No automatic payments or messages.

## Billing and next action
No billing or cloud deployment authorized by this review. Continue free local Node 22 and genuine client integration preparation. Alternatively, owner may separately authorize Blaze for team-wolfpack-2027-staging only; actual staging deploy still requires technical gates and explicit approval. Proposed safeguards if approved: project-specific £5 budget alerts at 50/90/100%, eligible service spend cap if available (not a guaranteed whole-project cap), zero min instances, max one instance, no public submission or scheduled jobs, monitor actual spend, stop on unexpected usage. No production billing modification.

## Decision
GO for local preparation and continued operation of the existing enquiry-only app. NO-GO for full production or new cloud deployment at this time. This is a completed review, not an activation or deployment.
