# V49 Phase 15.6 — release candidate testing

- V48 production and rollback: 6d4bd4a2a1734b6cebca23c092b6ceee8430ae43, successful Pages #1695 (48836319036).
- Tested V49 runtime baseline: a1ba5dce7b89fdd274222f7b5a644b9780cd115d.
- Exact V49 candidate (not deployed or attached to main): acce810df9c880efb36d096ae75a058d5599b60d.
- Compared blob hashes of 55 runtime files and assets in cumulative branch comparison, all available. Seven changed; 48 match V48. Created a candidate tree from current main plus only seven runtime blobs, then independently verified all 55 candidate blobs match the development baseline. No branch merge, backend or Firebase rule changes.
- The final regression now includes byte-level candidate integrity, manifest and public-only precache dependencies alongside the previous 67 suites. The manifest lists exact reviewed hashes and changed-file scope. A later runtime edit invalidates the pinned inventory until re-reviewed.

## Release scope
- admin-login.html
- icon-192.png
- index.html
- service-worker.js
- sponsorship-apply.html
- supporter-account.html
- welcome-to-pack.html

## Limits
The test runner uses isolated Chromium and mocked Firebase; actual production Security Rules, real account authentication and physical-device installation have not been independently audited. Release remains gated on phase 15.7 and explicit production authorization.
