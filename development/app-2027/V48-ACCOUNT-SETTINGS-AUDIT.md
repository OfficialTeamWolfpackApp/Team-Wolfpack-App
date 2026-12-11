# V48 Phase 14.1 — Account settings audit and overview
Existing verified account page already supports email/password sign-in, email verification, password reset, session persistence choice, password change with reauthentication and verified email change. Public supporter profile synchronisation and official member role/badge controls exist. No changes to these data paths or authentication methods in this phase.

Initial improvement: settings now shows a read-only private email, verification status and this-device sign-in state, cleared when signed out/unverified. Public/private guidance explains profile details and public comments, without implying a visibility toggle or deletion. Existing tabs and controls preserved.

Next: review sensitive form lifecycle and reauthentication account guards; review session persistence and credential clearing; examine public profile data minimisation, visibility and user controls against current rules; review admin authorization and private page cache policy; test safely with synthetic fixtures and explicit release approval. No live account data, backend rules or permissions touched.
