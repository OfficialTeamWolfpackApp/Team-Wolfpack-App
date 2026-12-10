# Phase 14.1 — Hosting choice and cost review (10 December 2026)
## Recommendation (not authorization)
Keep the approved GitHub Pages enquiry-only production release and existing Firebase configuration unchanged. Prepare a separately reviewable Firebase Functions v2 staging codebase using the existing staging project, but do not attach billing or deploy until owner explicitly approves. The owner can continue local development on Spark for £0 additional hosting cost; this does not provide a reachable server API.
## Choices
- Spark + current local emulator: no additional hosting charge; ideal during development; not a live managed backend.
- Firebase Functions v2 / Blaze: preferred because existing code uses Firebase Admin SDK, RTDB, Auth and App Check. Pay-as-you-go billing account required even within no-cost allowances. Existing production billing status not verified. Prefer separate staging, supported Node runtime (verify Node 22 with current CLI; local tests ran Node 24), europe-west1 subject to staging database locality review, no minimum instances, initially max 1 instance in staging, bounded requests, no scheduled jobs, least-privilege runtime identity, secret management, explicit deployment gate. Re-test dependencies/runtime and genuine deployed Auth/App Check.
- Cloud Run: alternative managed Node/Express runtime, pay-as-you-go billing required; more container/IAM operational work, not a no-billing alternative.
- Third party free hosting (e.g. Render): provider explicitly discourages production free instances. Could be used for disposable synthetic preview but adds credentials/network/availability concerns; not recommended for private financial records. Self-hosting requires server security/availability and ongoing operator responsibility.
## Cost illustrations (not quotes or invoices)
Cloud Run request-based free usage reference: 2m requests, 180k vCPU-seconds, 360k GiB-seconds (US base pricing; regional rates/credits and aggregate account usage matter).
A staging scenario of 10,000 requests/month, 0.5 s each, 1 vCPU and 0.5 GiB, no overlapping requests, implies 5,000 vCPU-s, 2,500 GiB-s. Under unused free allowance compute could be £0; cold starts, longer Auth/database operations, traffic, artifact storage, build, logs, secrets, database data transfers, reCAPTCHA and VAT may add charges. No usage measurements or actual billing account status are available. No guarantee of £0 or a maximum bill.
Realtime Database published allowances should be checked for actual account plan; pricing table shows 1 GB storage and daily 360 MB downloaded (~10 GB/month) on Blaze; billing guide describes monthly allowance. App Check reCAPTCHA Enterprise documented 10,000 free assessments/month. Artifact Registry free storage allowance 0.5 GiB per billing account; additional storage charged.
## Proposed cost controls (only with approval)
- Set project monthly budget alert at £5 (e.g. 50%, 90%, 100%); not a hard cap.
- If available, configure single-project/single-service Cloud Run functions spend cap at £5 gross estimated cost, subject to delayed enforcement and scope exclusions; overages billed, other services not capped. Review availability/eligibility and effect on uptime.
- Scale to zero; max 1 instance staging (brief exceedance possible); low concurrency and 30s timeout subject to load testing; server request/body limits, rate limiting before expensive work, minimal logs, artifact cleanup, monitor usage and disable staging API when not in use. No promise of maximum bill.
- Read-only billing check: gcloud.cmd billing projects describe team-wolfpack-2027-staging --format="value(billingEnabled)" and separately team-wolfpack-app. Do not run billing link or deployment commands.
## Sources checked 10 December 2026
- https://firebase.google.com/pricing/
- https://firebase.google.com/docs/projects/billing/firebase-pricing-plans
- https://firebase.google.com/docs/functions/quotas
- https://firebase.google.com/docs/functions/manage-functions
- https://cloud.google.com/run/pricing
- https://firebase.google.com/docs/database/usage/billing
- https://firebase.google.com/docs/app-check
- https://cloud.google.com/artifact-registry/pricing
- https://firebase.google.com/docs/projects/billing/budget-alerts
- https://docs.cloud.google.com/billing/docs/how-to/budgets-spend-caps
- https://render.com/docs/free
## Next
Phase 14.2 prepare gated runtime and test locally without billing/deployment; Phase 13 production no-go remains in force. No live activation, changes to existing production, billing, or charge authorisation granted by this review.
