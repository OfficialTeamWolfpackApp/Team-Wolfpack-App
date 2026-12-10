# Phase 17.3 — Selective release manifest (review only)
10 December 2026. Baseline inspected: 3ba2a3b030e7966ad2b22b9ff9d03517b2d658d2. This is not a deployable release or approval.

## Candidate inventory
- development/partnership-2027/production-management-entry.candidate.html (commit ee02c5e): new standalone static page; possible future root destination partnership-management.html, not authorized for publication.
- Static inspection: exactly two relative navigation links, both verified to exist in published baseline; six future feature cards closed, no scripts, forms or external resource URLs. Browser behavior and proposed root-level navigation wiring not yet tested.
- No existing root files changed by this candidate. Do not merge the development branch wholesale.

## Preserve baseline files and data
- admin-sponsorship-enquiries.html (blob 94f07114679e86ede454840a15b821ac6de5a99b) and admin-partnership-ledger.html (7a268d297c46d1ca50111ac63870c6f51c2cf5d3): current manual workflow.
- index.html (b29db9514e369e687e83ab6a619161343eda9a8a): existing app entry.
- supporter-profile.html (944063b4a61c921e192c8efafff878387db08ff8) and admin-badges.html (ebb3fb2bfd7dc66ae543218ddd44d3faed14ec0d): existing badges/points/profile implementation.
- service-worker.js (88d78cd8973ffa5cc07226c50c90a706c9e680b0): preserve existing PWA release; any future cache update requires separate installed-worker/offline regression test.
- Preserve team, fighters, sponsors, supporter profiles, legacy badges/points, existing accounts and app navigation. No data migration included; backup freshness and actual rules still require review.

## Gates
1. Recheck current main and exact manifest against fresh baseline before any release. Do not assume current main equals historical inspected commit.
2. Keep manual pages in service; don't substitute a closed-gate page for working management. No cache or navigation changes before approval.
3. Hosted API not available with current no-billing Firebase configuration. Server IAM/secret scope, genuine deployed workflow, legacy access replacement, consistency/retention, backup and rollback remain open.
4. Run staged browser and existing feature regression checks; separate explicit approval for any publication, rules change or backend activation.

NO-GO for production activation. No billing, IAM roles, database writes, hosting or production change performed.

## Phase 17.4 evidence
Owner reported exit-0 browser acceptance on 10 December 2026: widths 1280/375/320, six closed features, keyboard navigation to local destination stubs, no external requests or forms. Candidate remains unpublished; production pages and authenticated workflows were not tested by this run. Billing disabled; no additional runtime IAM privileges granted. No production activation or hosted API authorized.
