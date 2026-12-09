# 2027 partnership application integration (review only)

The development branch includes the 16 package enquiry previews and downloadable enquiry drafts. No production database or function has been changed. The existing public form gate remains false. Creator and brand submissions are explicitly blocked until a compatible backend is implemented. Existing records are preserved.

## Draft server contract
`application-validation.mjs` exports a pure validator for the future submission endpoint. Inputs are the fields emitted by the local enquiry draft, including programme, packageId, proposedAmountPence (integer or null for a bespoke agreement), and explicit contact consent. The server derives the package basis and status, rejects mismatched prices/categories, and ignores client privileges and timestamps. A brand's proposed value is not payment. The server must add a server-generated creation timestamp and record ID. Do not replace the existing function with this validator alone.

## Release requirements (not verified)
1. Obtain the actual deployed Firebase function source and Realtime Database security rules, including the administrator authorization model and staging project.
2. Review existing application records and compatibility with the legacy business and individual package identifiers. Preserve history.
3. Integrate the validator into a new staged HTTP endpoint. Require valid App Check, explicit allowed origins, POST JSON, bounded request sizes, rate limits and abuse controls; do not rely on client-side validation. Review privacy notices and retention.
4. Restrict personal application records to the authorized administrators and trusted service account; reject client-side direct writes and unauthorized reads. Test rules in an emulator or staging project. Do not publish records into supporter profiles.
5. Verify real submissions with synthetic records, rejection of tampered input, duplicate/replay handling, administrator review and status transitions. Verify no public status or record access by email alone.
6. Build authenticated applicant tracking and admin audit trail before enabling applicant accounts. Keep approval separate from payment verification and public recognition.
7. Update the front-end endpoint and payload to the reviewed schema, enable categories deliberately, test mobile and desktop, and obtain deployment approval. Never flip the current gate without these steps.

The current downloadable enquiry is user-controlled: no automatic email, Firebase write or payment occurs. The applicant can manually email the completed text file.

## Admin management preparation
The existing authenticated enquiries page now includes programme counts, status/programme filters, search, and a private agreement-draft workflow for manual enquiries or existing records. Existing authorized status and deletion controls are retained unchanged; no new database write is enabled. The draft captures separate proposed cash and product/service amounts, dates, selected 2027 package, proposed benefits and notes. It downloads a text file, not a contract or signed record. Legacy package references require manual selection rather than automatic conversion. No automatic renewal or award is made. Before live release, review authorization, record access, audit trails, agreement persistence and status transitions in staging.

## Payment and renewal ledger (development)
The administrator-only page `admin-partnership-ledger.html` uses the existing sign-in check to reveal a local working ledger. It has no database or payment-provider connection. A user imports/exports private JSON manually; session records clear at authentication change, and there is no localStorage. Do not store card or bank details. Verified transaction status is a manual assertion, not bank verification. All amounts are integer pence; refunds are negative. The totals include signed agreements only and count verified transactions only. In-kind value is separate from cash. Due/expired renewal alerts use UK dates, with no automatic renewal or sending. Renewed terms should have new agreement references. The downloadable renewal template is a draft only. The ledger validator rejects cross-category packages, invalid dates, duplicate IDs/references and orphan transactions. Tests: `node development/partnership-2027/ledger.test.mjs`. Before production integration, implement authenticated/authorized server persistence and an audit log, transaction reconciliation, security checks and staging tests. No checkout or live payment collection is enabled.
