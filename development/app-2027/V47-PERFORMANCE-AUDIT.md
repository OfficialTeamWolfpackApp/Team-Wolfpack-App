# V47 Phase 13.1 — initial performance audit (11 December 2026)
V46 is live; V47 development branch only.

## Source and live asset baseline
Read-only HTTP HEAD content lengths (bytes, original V46 asset files; not measured total transferred page payload):

| Asset | Bytes |
|---|---:|
| team-wolfpack-banner-new.png | 3066038 |
| pack-banner.jpeg | 414708 |
| mrs-wolfie-banner.png | 2363586 |
| sponsors-banner.png | 2562670 |
| fights-banner.png | 2897931 |
| merch-banner.png | 2341742 |
| gallery/gallery-banner.png.png?v=3 | 2770096 |
| bry-kelly.jpg | 2320506 |

The homepage HTML is approximately 205 KB uncompressed. The greatest opportunity is oversized banner artwork and a large roster image, not HTML whitespace. No real-world LCP or mobile network timing was measured in this source-only audit.

## Phase 13.1 changes
- Keep one visible hero banner eager/high priority per main page (seven pages).
- Async decoding for banners, appropriate portraits and logos; low priority menu logo.
- Lower roster photos and static sponsor images use native lazy loading; first roster portraits remain eager/default.
- Existing gallery and fight-image fallback behavior retained; original artwork and Firebase logic unchanged.
- Browser validation and measured before/after performance remain required before production release.

## Next
Create size-optimised responsive derivatives while retaining originals and verifying visual quality, dimensions and fallback behavior. Follow with mobile layout, script/runtime efficiency, cache and isolated browser regression and production release review.
