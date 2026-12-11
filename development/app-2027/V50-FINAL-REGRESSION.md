# V50 Phase 16.4 — Final regression candidate

V49 production rollback commit: acce810df9c880efb36d096ae75a058d5599b60d (Pages #1696, 48883186027).
V50 reviewed runtime baseline: ccaee1e54d186b5a27a5f1043d7d8a72490989a7. All previous 68 active suites passed against identical runtime (48885663143).

V50 exact runtime-only release candidate: 83234ebc807216d751b96ecfbdef310f31a968ad. Created from V49 main plus the 22 approved branding/cache/manifest changes. Directly verified 56 candidate blob hashes match the reviewed development runtime, including 34 unchanged files. Pinned all reviewed hashes in v50-release-candidate.json. The new suite validates byte-level integrity and shell dependencies; the earlier 68 suites remain active.

## Candidate runtime files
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

The release candidate is not attached to the production branch. No Firebase rules, production account data, permissions, existing artwork or separate Mrs Wolfie app changes. Isolated Chromium and synthetic authentication do not certify production Firebase rules or physical device installation. Final production approval and deployment remain separate phases.
