# AD1 Contracts integration

The administrator ledger opens the amendment queue at `#contracts`. It uses the
same-origin route `POST /api/admin/contracts`. No route or data has been
published by this change. The tab fails closed when the service is unavailable.

Bind the route in the trusted service to `firebaseContractsHandler` from
`agreement-contracts-handler.mjs`. Pass the Admin SDK Auth and App Check
instances, a server-managed Set of authorised administrator UIDs and a private
Realtime Database reference. Verify direct client reads and writes are denied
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
