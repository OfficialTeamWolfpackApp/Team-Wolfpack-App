# V47 Phase 13.2 — Responsive asset compression
Created 16 WebP derivatives from existing artwork. Original image files remain unchanged; original dimensions and aspect ratio retained for full-size banner variants. Mobile banner candidates are 768 px wide, with a larger variant for high-density screens. Meet the Pack uses its original desktop JPEG because full-size WebP was larger; its mobile candidates are 768/1440 px. Bry Kelly's roster portrait uses 480/960 px candidates.

Smallest candidate total for seven banners plus the portrait: 18737277 bytes original vs 753980 bytes WebP (96.0% reduction), across separate pages. This is not a single-page transfer or measured loading time. Browser selection depends on viewport and device pixel ratio.

WebP quality 86 (85 for portrait), Lanczos resizing, visual side-by-side mobile review. Original PNG/JPEG fallback retained via picture. Intrinsic banner dimensions reserve space; custom Mrs Wolfie banner overrides clear the default source and restore it when the default is selected. Full browser and real loading performance checks remain pending.
