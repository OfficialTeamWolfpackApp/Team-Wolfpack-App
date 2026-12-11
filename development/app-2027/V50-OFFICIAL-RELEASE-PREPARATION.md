# V50 phase 16.1 — Official 2027 release preparation

## Baseline (11 December 2026)

- V49 live: acce810df9c880efb36d096ae75a058d5599b60d
- GitHub Pages #1696: successful, run 48883186027.
- V49 development baseline: 4567b36b278541f32d6f1048ac7548c0571fc5f5; all 68 regression suites passed (run 48880352595).
- 55 runtime files/assets in cumulative development comparison are byte-identical to production, none missing or different. Production and development histories differ because prior releases were explicit runtime-only commits, so never merge wholesale.
- V49 is the V50 rollback point. Do not change main until explicit production approval.

## Branding inventory

The following 18 reviewed public runtime pages contain hard-coded 2026 copyright text; none of them has an automatic year mechanism:
- about.html
- billy-burton.html
- bry-kelly.html
- contact.html
- fights.html
- greig-sloan.html
- home.html
- kelly-mcsporran.html
- merch.html
- mr-wolfie.html
- mrs-wolfie.html
- pack.html
- richard-davies.html
- socials.html
- sponsors.html
- sponsorship-apply.html
- supporter-profile.html
- updates.html

For the 2027 edition, use a consistent restrained 2027 release label, review the stale footer wording and preserve historical dates, names, artwork, theme colours and the existing app navigation. Review the app manifest presentation (currently Official Team Wolfpack Mobile App) while preserving the installed app name, start URL, scope and identity. Do not replace all occurrences of 2026 indiscriminately. The current manifest and icon dimensions passed V49. The separate Mrs Wolfie app is outside the approved runtime scope.

## Release gates

| Phase | Deliverable |
|---|---|
| 16.1 | Official release plan, baseline parity, branding inventory, rollback confirmation |
| 16.2 | Targeted official 2027 branding/presentation, copyright wording and manifest metadata, version-aware cache transition; keep identity, routes and user data unchanged |
| 16.3 | Production compatibility: actual V49 vs V50 blob comparison, allowlists, endpoint parity, public-only precache, existing installed identity |
| 16.4 | Final regression: all current feature and worker checks, V49-to-V50 upgrade, branding checks, exact candidate integrity |
| 16.5 | Production approval: seven-or-more file scope determined by actual review; no backend/testing files in release |
| 16.6 | Explicitly authorized V50 deployment, GitHub Pages result |
| 16.7 | Live read-only smoke checks, deployed cache version, launch/guest/home navigation, rollback retention and release summary |

The V49 pinned release hash test is historical once V50 runtime changes start: retain it and its manifest in the repository; replace it in the active development workflow with V50-specific release checks rather than weakening its assertions. Current feature tests remain active. No production Firebase Security Rules or App Check enforcement audit was possible from this branch; never claim backend security certification. No live submissions, payment flows, push notifications, account changes, backend deployment or external launch announcements are authorized by this preparation phase.

## Acceptance criteria

- V50 runtime differences limited to the approved release scope; no unrelated data, historical records or administrator permissions changed.
- All active isolated test suites pass; report any residual device/backend verification limits.
- Actual deployed worker publicly confirms V50 only after release.
- Rollback commit preserved; production deployment requires explicit approval.
