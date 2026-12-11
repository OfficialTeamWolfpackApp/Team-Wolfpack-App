# V47 Phase 13.5 — PWA cache efficiency
Cache version: team-wolfpack-v47-performance2027.

- Installation fetches public shell assets in bounded batches of three; existing welcome artwork and sound remain precached. Only the smallest homepage WebP is added to the installation payload (109,290 bytes).
- Sixteen explicitly allowlisted, versioned WebP URLs are cache-first on demand. Canonical full-image responses require status 200 and image/webp content type to be stored. Query variants and range requests bypass this asset cache. Cache storage failures do not prevent an otherwise successful response.
- If a device changes viewport while offline, a previously cached rendition of the same artwork may be returned; never substitute another image. If no rendition exists, return 503.
- Public page and static fallback now consult only the current Wolfpack cache; unrelated caches are retained but not used as fallback. Activation removes outdated Wolfpack caches.
- Existing network-only administration, member, fight/ticket, shared announcement and enquiry routes remain network-only. Notification handling and Firebase configuration are unchanged.

Simulated tests exercise installation concurrency, repeat fetch avoidance, cache isolation, invalid content type, query/range bypass, resize fallback, missing artwork and existing protected route restrictions. Isolated installed Chromium test additionally serves real WebP fixtures and verifies byte lengths and request counts. No production or Firebase writes.
