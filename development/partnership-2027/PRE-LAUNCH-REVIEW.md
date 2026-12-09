# Phase 9 — pre-launch decision (9 December 2026)

## Evidence reviewed
- Main baseline: `05d7625240687399ae24a2358c5cca71b1997aec`. At review start the development branch was 75 commits ahead and 0 behind main.
- Owner's 18:48 GMT integrated emulator run exited 0: 16 approved package applications, one declined, actual demo RTDB storage, manual local agreement and recognition drafts, consent and ledger calculations. All earlier isolated browser and rules tests passed; genuine staging App Check verification passed separately.
- Existing JavaScript blocks on home, sponsors, admin dashboard, admin badges, member badges and supporter profile are byte-identical to main. Existing sponsor grid tail is unchanged.
- Public application gate remains false, endpoint blank and enabled programme list empty. The PWA cache version was advanced to v34 and the seven public package/recognition pages added to the existing network-first cache list. Syntax was checked; installed-PWA update behavior is still to be smoke-tested.
- No production database data, rules, functions, payment connectors or role/badge permissions are modified.

## Recommended release: enquiry-only first
The 26 app files in `enquiry-only-release-manifest.json` are the proposed release allowlist. This is a review manifest, not an instruction to deploy. Do not merge the entire development branch: exclude test fixtures, scripts, staging probes, backend candidate files and review documentation. Preserve the existing live sponsor/supporter data, authentication, badges and remaining app sections. Keep all public online submissions/payment gates off. Existing admin status controls remain subject to existing database permissions; agreements/ledger/certificates stay explicitly local and draft-only. No new actual badge awards, profile publications or reminders.

## Full online launch: NO-GO
Remaining requirements: compatible deployed 2027 HTTP function with genuine end-to-end App Check and data permission tests; verified current live rules (never replace with demo fixture); durable private agreements, audit history and applicant tracking; payment reconciliation; administrator issue/revoke and consented public recognition; retention/privacy and rollback review. A staging hosting probe on Spark does not prove a deployed Functions endpoint. Paid billing or production deployment must be deliberately authorized. The production staging guard still rejects production.

## Release checklist — must complete before any production change
1. Owner chooses scope and approves a selective release candidate. Confirm business badge artwork remains text preview, fees/benefits are proposed and subject to agreement.
2. Re-check current main SHA and deployment mechanism, confirm no unrelated updates or automatic preview/publication effects. Preserve an immutable backup reference and record existing deployment version. If main changed, review differences before proceeding.
3. Assemble selective candidate from current main and exactly the manifest files; verify diff and all references. No secrets, test runners or database rule fixtures in public deployment.
4. Smoke-test preview at desktop/mobile and installed-PWA update; verify old sponsorship records, badge permissions, sign-in and existing sponsor display without making production writes. Check no production Firebase calls from staging previews.
5. Owner explicitly approves production deployment, release scope and maintenance window. Document rollback: restore previous app deployment or revert selective release against recorded baseline, verify old app and cache refresh, never roll back live database data blindly.
6. Publish only the approved scope, verify public links, existing sign-in and member/sponsor navigation. Keep full online release separately blocked until its readiness requirements are satisfied.

**Decision today:** isolated testing passed; enquiry-only release candidate can be prepared after scope approval; full online production activation is not approved or ready. No main merge or deployment was performed.


## Owner approved Option 1 — candidate assembled
Release branch: `release/2027-sponsorship-enquiry-only`. Candidate commit: `3ba2a3b030e7966ad2b22b9ff9d03517b2d658d2`, parent `05d7625240687399ae24a2358c5cca71b1997aec`. Constructed a single commit from the exact 26 manifest paths, reusing verified development blob SHAs, with no removals. GitHub compare confirmed 1 ahead, 0 behind main, 26 changed paths; the public gate remains false, endpoint blank and enabled programmes empty. No push workflow runs were reported for the candidate at verification time. Main remains on the baseline. No PR merge, production deployment, backend/rules update or billing change. Next: preview and PWA update smoke test, confirm production deployment mechanism and explicit owner approval before release.
