# V49 phase 15.1 — Complete integration review

## Baseline

- Production: V48, commit 6d4bd4a2a1734b6cebca23c092b6ceee8430ae43, Pages #1695.
- Tested development baseline: 4eed8584d254dfe50bde91ece0b054eb7b6ecc16, V48 regression run 48834300708.
- Exact blob SHA comparison across all 52 runtime files and assets in the development-vs-main comparison: 52 identical, none unavailable. Branch histories diverged because prior releases were selective runtime publications; do not merge wholesale.
- No runtime files or Firebase configuration changed by this phase.

## Regression inventory

88 existing suites: 30 previously active, 34 additional feature suites reactivated, 24 historical service-worker suites retained for version-specific history. Current V48 simulated and installed worker suites already cover the public shell, private/admin routes, stale cache rejection and WebP behavior. Avoid running historical cache-version assertions against the current worker without adaptation.

| Suite | Integration disposition |
|---|---|
| account-public-profile-privacy | Existing CI |
| account-sensitive-controls | Existing CI |
| account-session-controls | Existing CI |
| account-settings-overview | Existing CI |
| admin-announcement-list | Reactivated in V49 CI |
| admin-dashboard-layout | Existing CI |
| admin-dashboard-search | Existing CI |
| admin-fight-list | Existing CI |
| admin-gallery-filters | Reactivated in V49 CI |
| admin-installed-worker | Historical worker (version-specific) |
| admin-notification-review | Existing CI |
| admin-pwa | Historical worker (version-specific) |
| admin-session-controls | Existing CI |
| admin-supporters | Reactivated in V49 CI |
| admin-ticket-manager | Reactivated in V49 CI |
| app-navigation | Reactivated in V49 CI |
| community-installed-worker | Historical worker (version-specific) |
| community-pwa | Historical worker (version-specific) |
| fight-announcement | Existing CI |
| fight-countdown | Existing CI |
| fight-event-details | Reactivated in V49 CI |
| fight-installed-worker | Historical worker (version-specific) |
| fight-mobile-layout | Reactivated in V49 CI |
| fight-pwa | Historical worker (version-specific) |
| fight-supporter-actions | Reactivated in V49 CI |
| fight-ticket-centre | Reactivated in V49 CI |
| fight-ticket-presentation | Reactivated in V49 CI |
| gallery-cards | Reactivated in V49 CI |
| gallery-filters | Reactivated in V49 CI |
| gallery-installed-worker | Historical worker (version-specific) |
| gallery-pwa | Historical worker (version-specific) |
| gallery-swipe | Reactivated in V49 CI |
| gallery-viewer | Reactivated in V49 CI |
| home-navigation | Reactivated in V49 CI |
| home-quick-access | Existing CI |
| live-updates-cards | Reactivated in V49 CI |
| live-updates-community | Reactivated in V49 CI |
| live-updates-filters | Reactivated in V49 CI |
| live-updates-sharing | Reactivated in V49 CI |
| membership-installed-worker | Historical worker (version-specific) |
| membership-pwa | Historical worker (version-specific) |
| merchandise-admin | Reactivated in V49 CI |
| merchandise-catalogue | Reactivated in V49 CI |
| merchandise-editions | Reactivated in V49 CI |
| merchandise-enquiry-planner | Reactivated in V49 CI |
| merchandise-installed-worker | Historical worker (version-specific) |
| merchandise-personalisation | Reactivated in V49 CI |
| merchandise-pwa | Historical worker (version-specific) |
| navigation-installed-worker | Historical worker (version-specific) |
| navigation-pwa | Historical worker (version-specific) |
| notification-banner | Reactivated in V49 CI |
| notification-preferences | Reactivated in V49 CI |
| notification-registration-status | Reactivated in V49 CI |
| notification-targets | Existing CI |
| notifications-installed-worker | Historical worker (version-specific) |
| notifications-pwa | Historical worker (version-specific) |
| partnership-installed-worker | Historical worker (version-specific) |
| partnership-pwa | Historical worker (version-specific) |
| performance-browser-benchmark | Existing CI |
| performance-image-loading | Existing CI |
| performance-installed-worker | Existing CI |
| performance-js-efficiency | Existing CI |
| performance-mobile-layout | Existing CI |
| performance-pwa | Existing CI |
| performance-responsive-assets | Existing CI |
| roster-browser | Existing CI |
| roster-installed-worker | Historical worker (version-specific) |
| roster-pwa | Historical worker (version-specific) |
| sponsorship-admin-navigation | Existing CI |
| sponsorship-manual-enquiry | Reactivated in V49 CI |
| sponsorship-package-comparison | Reactivated in V49 CI |
| sponsorship-package-finder | Reactivated in V49 CI |
| sponsorship-showcase | Reactivated in V49 CI |
| supporter-activity-milestones | Reactivated in V49 CI |
| supporter-featured-badges | Reactivated in V49 CI |
| supporter-membership-card | Reactivated in V49 CI |
| supporter-profile-tabs | Existing CI |
| supporter-public-profile | Existing CI |
| team-wolfie-navigation | Existing CI |
| tickets-installed-worker | Historical worker (version-specific) |
| tickets-pwa | Historical worker (version-specific) |
| wolfie-admin-integration | Existing CI |
| wolfie-browser | Existing CI |
| wolfie-fighter-profile | Existing CI |
| wolfie-installed-worker | Historical worker (version-specific) |
| wolfie-partnership-links | Existing CI |
| wolfie-pwa | Historical worker (version-specific) |
| wolfie-shared-fights | Existing CI |

## Subsequent phase checks

- Run expanded regression against the development branch; investigate failures, including fixture drift, before release.
- Review cross-feature navigation and integration, mobile/responsive and accessibility, offline/cache and authentication boundaries, and final production compatibility.
- Review staging/emulator backend and deployment requirements separately; test mocks do not prove production Firebase authorization. Do not send real notifications, submit applications, change account records, modify Firebase rules, or deploy during this review.
