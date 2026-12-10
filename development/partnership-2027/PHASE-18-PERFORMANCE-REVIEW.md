# Phase 18.1 — Performance baseline
10 December 2026. Owner-reported isolated demo RTDB test exit 0 after fixture correction 1420b87. 36 operations, concurrency 6, four SDK clients, 2,091ms total, p50 256ms, p95 553ms, max 603ms; initial root 27,077 bytes, final 47,436 bytes (serialized JSON, not network usage). All 36 operations succeeded, expected records and sentinel preserved. Synthetic identity and synthetic data only.

This is a small local baseline, not production capacity, cost or latency validation. The shared private-root transaction creates growing payload and retry contention as records accumulate; further realistic-size and deployed staging testing required before production. No production access, deployment or billing changes.
