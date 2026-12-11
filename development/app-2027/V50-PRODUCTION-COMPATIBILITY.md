# V50 Phase 16.3 — Production compatibility checks

V49 production baseline: acce810df9c880efb36d096ae75a058d5599b60d. V50 development branding baseline: 87f88a43d19a1251bef617f85caaba9f61748a2f.

Direct Git blob comparison across 56 reviewed runtime files/assets: 22 changed and 34 byte-identical; all fetched successfully. All 22 changed text files match the reviewed phase 16.2 source edits precisely, with the V49 base bytes matching the previous source. All 39 reviewed text runtime files retain identical Firebase project configuration and Cloud Function destinations. The seven reviewed admin allowlist pages are byte-identical to V49. Manifest JSON differs only in description (name, short name, scope, start URL, display, orientation, theme and icons retained). Service worker differs only in cache name; reversing the cache name reproduces the live V49 source byte-for-byte. Artwork and icon files are unchanged. No external app, backend rules, permission or payment changes.

## Approved runtime scope for final candidate testing

- about.html
- billy-burton.html
- bry-kelly.html
- contact.html
- fights.html
- greig-sloan.html
- home.html
- index.html
- kelly-mcsporran.html
- manifest.json
- merch.html
- mr-wolfie.html
- mrs-wolfie.html
- pack.html
- richard-davies.html
- service-worker.js
- socials.html
- sponsors.html
- sponsorship-apply.html
- supporter-profile.html
- updates.html
- welcome-to-pack.html

The V49 production commit remains the rollback point. The expanded V50 feature, branding and installed-worker suite is running against the branding baseline; final V50 candidate integrity and acceptance are phase 16.4. This comparison verifies compatibility of client source and installation identity, not production Firebase authorization or physical-device installation. Production remains V49 until explicit approval.
