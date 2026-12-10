# Team Wolfpack 2027 — Phase 13 release review (10 December 2026)
## Decision: GO for isolated recovery rehearsal; NO-GO for live activation
Do not merge the development branch wholesale, deploy new Firebase rules or functions, enable online forms, or change billing.
## Evidence
- Phase 12: seven isolated stages passed; all 16 package workflows completed.
- Phase 13.1–13.6: owner supplied pass logs for 22 API routes, dashboard/account/finance/recognition/renewal candidates, including actual loopback browser and demo database tests for financial, recognition and annual-term panels.
- Phase 13.7: genuine staging ID-token signatures and expected App Check app verified, explicit read-only staging account lookup with verified email, disabled-account and revocation timestamp checks, role/owner isolation and malformed token rejection passed through local API. This does not test actual session revocation/expiry, deployed Functions SDK bindings or staging RTDB. The local test lookup is not a production authentication adapter.
- Phase 13.8: unit backup scope/integrity tests passed. New emulator rehearsal requires empty demo database, builds full synthetic workflow, writes a temporary checksummed file, rejects tampering, clears only four synthetic scoped paths, restores and compares exact data, preserves unrelated sentinel, then retests API and permissions. Owner supplied 10 December 01:03 GMT exit-0 Windows emulator result: exact scoped recovery, tamper rejection, legacy sentinel preservation, recovered API and owner/revocation/security checks passed. All eight planned Phase 13 isolated stages completed. Production no-go remains. Temporary synthetic file removed on exit. SHA-256 detects accidental corruption; it is not an authenticity signature or encryption.
## Verified GitHub references (read-only comparison)
- main identical to 3ba2a3b030e7966ad2b22b9ff9d03517b2d658d2, the approved enquiry-only release.
- backup/pre-2027-sponsorship-20261209 identical to 05d7625240687399ae24a2358c5cca71b1997aec.
- rollback/2027-sponsorship-enquiry-only identical to deec11bb643db1e5bcd47c8643d50fd5a2518069.
These protect source/website rollback, not Firebase data or user sessions.
## Remaining production blockers
1. A reviewed deployable staging runtime is needed; Spark static hosting alone has not deployed the API. Resolve hosting/runtime and cost choices with owner before any billing or deployment.
2. Real client wiring and admin workflow: dashboard preview and account preview are local candidates; actual Auth session integration, server-side application status/review, successor owner tracking/profile display and term-aware financial/recognition UI remain unfinished. Review package price/entitlement policy for later terms.
3. Harden API rate limits, parser error handling, runtime credentials, origin/config, monitoring and logs; test genuine Auth expiry/revocation and real SDK binding in deployed non-production runtime.
4. Cross-path consistency for agreement, cash, recognition, consent and renewals; atomic term activation currently uses a broad private-root transaction and is not proven scalable. Review bounded storage/indexing, races, refund and ended/cancelled reconciliation, retention, reoffer/reissue.
5. Production data/schema/rules inventory and regression review; compare existing roles/badges, applications, notifications, legacy functions and app navigation. Never deploy demo rules. Actual production backups (including rules, Auth/configuration where appropriate) must be made privately with owner authorization, encrypted/restricted off-site retention and tested restoration in separate non-production environment. No production backup or restore performed in Phase 13.8.
6. Prepare selective release manifest from current main and a scoped rollback plan preserving current app state. Verify a complete deployed staging workflow, obtain approval for exact production changes, use a maintenance window if required, check live health and maintain rollback criteria.
## Recovery rehearsal boundaries
The synthetic recovery runner is not a general-purpose backup command. It refuses non-demo configuration, requires an empty emulator, and operates on synthetic data it just created. Never point it at production or reuse it to restore real records. No production data, passwords or tokens should be stored in GitHub.
