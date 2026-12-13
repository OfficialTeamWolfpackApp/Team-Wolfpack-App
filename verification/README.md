# V70 certificate lookup

Deploy the verification function before releasing the Pages changes. From the repo root use an authorised Firebase project account and run

    firebase deploy --project team-wolfpack-app --config firebase.v70.json --only functions:certificate-verification

Use a dedicated runtime identity with read-only Realtime Database access. Review invocation cost limits before enabling public access. Each request with a well-formed key reads the whole private ledger and rebuilds status. Monitor traffic and move to an indexed projection before scaling up. No database rule changes are required. Do not expose the ledger publicly.

Confirm the live HTTPS endpoint accepts a POST from https://app.officialteamwolfpack.com with a JSON key of 32 zeroes and returns Unknown. Check active and revoked examples in staging before merging. No public response should include a name, agreement ID or payment. A copied QR cannot prove identity. Keep the bundled ledger validators and event replay in sync with the admin page.

V69 documents have no codes. Reissue eligible certificates to add one. An unissued preview is unknown until the ledger write succeeds.
