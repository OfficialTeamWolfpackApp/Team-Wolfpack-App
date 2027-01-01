# AD1 Contracts integration

The administrator ledger opens the amendment queue at `#contracts`. It uses the
same-origin route `POST /api/admin/contracts`. No route or data has been
published by this change. The tab fails closed when the service is unavailable.

Mount both POST routes on the trusted JSON router with `mountContractsRoutes` from
`agreement-contracts-handler.mjs`. Pass the Admin SDK Auth and App Check
instances, a server-managed Set of authorised administrator UIDs and a private
Realtime Database reference. Supply a trusted `currentRevision(agreementRef)`
lookup for the sponsor route at `/api/sponsor/amendments`. The service must
invalidate the previous invitation when the current revision changes.
Both routes require App Check and verified identity tokens. Verify direct client reads and writes are denied
before connecting any records. Never point this reference at the ledger.

The Firebase adapter expects each document reference (for example TW-AD1-D001)
to contain one JSON string encoding the existing amendment transaction aggregate.
The source agreement includes the canonical draft fields and PDF hash. Keep PDF
bytes and invitation secrets out of this store. Existing stores with a different
layout can bind the same handler through createContractsHandler using a trusted
list, read and retrying transaction adapter. The sponsor submission service and
administrator service must use the same authoritative records.

A discussion locks completed items. Saving a resolution archives the previous
review. Apply approved edits manually to the prefilled draft before confirming.
Reservation writes the next draft under revisions and preserves the source.
It does not issue, sign, supersede or change a partnership.

The grouped browser test uses an isolated in-memory aggregate and Firebase
test doubles. A private staging check should verify the route, App Check,
administrator revocation, data format and concurrent writes before release.

The contracts-emulator CI job exercises both HTTP routes against a local
Realtime Database emulator using two independent Admin SDK clients. It checks
sponsor submission, privacy, cross-client reads and simultaneous writes.
The Firebase Auth emulator creates synthetic accounts, signs them in and
verifies the resulting ID tokens through the Admin SDK. Tests cover revoked
sessions, disabled accounts, unverified email and administrator membership.
App Check uses a test double. The local database fixture denies all direct
client reads and writes, including requests from allowlisted administrators.
These tests exercise demo rules only. They do not establish live access policy.

## Continuation notes

Use the development branch and the V128.19 acceptance workflow. The private
deployment still needs an identified staging project, a trusted current revision
lookup, route registration and confirmation that the actual database rules
deny client access. Validate real App Check and token revocation in staging
before any release. Keep the production ledger separate from test records.

The original seven-stage plan has not been recovered from the earlier chat.
This file describes AD1 only. It does not define or renumber later stages.
