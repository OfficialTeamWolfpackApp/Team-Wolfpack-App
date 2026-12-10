# Team Wolfpack 2027 — free-plan operating guide
10 December 2026. Owner selected remain free after Phase 19. Staging billing stays disabled. The existing enquiry-only production release is the active workflow; backend candidates remain closed.

## Sponsor/supporter workflow
1. Browse the existing 16 package options and download an enquiry for manual contact. No online application or automated payment is enabled.
2. Contact Team Wolfpack using the published enquiry instructions. The manager reviews the enquiry and confirms the actual package, dates and benefits privately.
3. An authorised administrator can use the existing admin-sponsorship-enquiries.html page to review existing authorised records and download private agreement drafts. A downloaded draft is not a signed agreement, submission or bank receipt.
4. Record mutually agreed terms and retain actual signature evidence separately in private storage. No automatic assignments, public badges, emails or renewals.

## Manual ledger operations
- Open existing admin-partnership-ledger.html after authorised sign-in. Load the most recent private JSON ledger, or begin empty only if there is no existing ledger. The page uses an in-memory ledger, not a cloud database. Loading replaces in-memory state after confirmation.
- Use one controlled master file and one administrator editing it at a time to avoid divergent copies. Download a new version immediately after every change and before signing out, refreshing, closing or switching devices. Confirm the file exists and retain dated private copies. The downloaded JSON is not encrypted by the app; store it securely and never post it to GitHub/chat.
- Use unique payment references and positive amounts for receipts, negative for refunds. Independently confirm actual transactions before marking verified; the page does not move money or check bank accounts. Never enter card or bank details.
- Review expiry and renewal indicators manually. Do not carry an old receipt or award into a fresh annual term automatically. Record agreement changes and supporting evidence privately.

## Preserve existing app
Do not change production Firebase rules, roles, profile badges, or production PWA cache. Preserve existing legacy accounts and manual workflows. Use the staging test project only for experiments. Production RTDB backup previously verified; it is not a full Auth/Storage/Functions backup.

## Restart criteria
No further routine local regression needed for the frozen checkpoint. Full hosted workflow requires separate approved hosting/billing decision and genuine staged acceptance, plus production backup, migration and rollback review and explicit activation approval. Do not bypass the disabled gates. Existing free-plan operation is the supported path until then.
