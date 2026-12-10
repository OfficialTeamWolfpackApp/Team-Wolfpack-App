# Team Wolfpack app improvement review — 10 December 2026
Free-plan development only. New branch from main; no production changes. Sponsorship development branch remains separate and disabled.

## Highest priority: stale fighter presentation
Owner stated Mrs Wolfie is the only current fighter; Greig Sloan remains Corner Team. Current source still contains stale presentation:
- home.html line 7796: default Next Fight picture greig-sloan.jpg while name reads Mrs Wolfie. Use the existing Zoey photo or a neutral empty-state; avoid displaying incorrect fallback.
- home.html lines 7997–8030: static upcoming Greig Sloan fight placeholder for 19 September, Unfinished Business. Replace stale placeholder with neutral loading/no-confirmed-fight state; retain historical fixtures and dynamic Firebase fight records, do not invent dates.
- home.html line 11518: official welcome role says OFFICIAL FIGHTER • TEAM SLOAN; update public fallback to Corner Team. Other fighter metadata may be historical; review before removing.
- pack.html lines 1539–1570: Greig labelled fighter profile/Boxer • Team Sloan. Update current role and placement; retain profile and historical material.
- greig-sloan.html line 1607: current header TEAM SLOAN • BOXER. Update current-role presentation, preserve historical boxing results and team association where appropriate.
- No direct changes to production Firebase roles or official badges: these require current record review and explicit separate approval. Static source review does not establish current live Firebase roles or fight state.

## Other worthwhile improvements
- Home page is large (~200k source bytes), with static fallback and dynamic fight status; audit loading/error states, mobile performance and PWA offline behavior before refactoring.
- Sponsors hub already has 16 packages and four category pages. Review public CTA clarity and links; keep manual enquiry, no new online submission.
- Admin dashboard has existing notification, fight, profile, badge, sponsor and enquiry tools; prioritise navigation clarity rather than replacing working tools. Existing ledger remains local download only.
- Supporter account already includes verification, profile, featured/awarded badges and activity. Review accessibility and privacy without modifying roles or Firebase rules.

## Suggested sequence
1. Correct current roster and stale home fallback, preserving history. Isolated source/browser review, then explicit publication approval.
2. Improve homepage fight empty/loading state and PWA cache regression.
3. Review sponsorship CTA and manual admin UX.
4. Review supporter profile and navigation accessibility.
No paid services, live database writes or deployments authorized; no exact screenshots or browser performance metrics from this source-only audit.
