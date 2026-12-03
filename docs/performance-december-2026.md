# Performance update — 3 December 2026

- Solution navigation renders immediately while the hero photo loads. Previously
  navigation awaited the image request (up to its eight-second timeout). Image
  dimensions and aspect ratio are now reserved from generated metadata, preserving
  layout and the existing entrance transition. Rapid route changes remain guarded.
- Same-size WebP delivery copies reduce three JPEG solution photographs by 11–39%.
  The building-management carousel photo downloads 30–33% fewer bytes at every
  responsive size. All originals, content, slides and interactions remain present.
- Vercel explicitly caches versioned assets and styles in the browser; unversioned
  resources retain revalidation, with a one-day font cache. The main script's URL
  version was incremented so existing visitors receive the update.

## Verification

- Chromium, 390px and 1440px: with the solution image request blocked, the original
  page was still waiting at 1,500ms. Updated solution content became visible in
  306ms and 297ms respectively. These are local controlled navigation measurements,
  not whole-site loading scores or a prediction for every device.
- Blocked/failed images, rapid route changes and returning home passed.
- All nine slides, mobile swipes, desktop arrows, menus and keyboard navigation,
  statistics, expansion controls, ten solution routes, observer cleanup, mocked form
  submission, five static pages and reduced-motion behavior passed on both widths.
- Before/after section text and dimensions match on both widths. Resource and
  JavaScript error checks pass; CSS remains unchanged and its generated file checks.
- Updated the older counter test to read current year-dependent targets rather
  than assert stale hard-coded years of experience.

Reproduce with `python3 -m http.server 5511 --bind 127.0.0.1`, then
`node tools/slow-network-check.cjs`, `node tools/interaction-check.cjs`, and
`node tools/performance-check.cjs`. Delivery images and metadata can be regenerated
with `python3 tools/optimize-solution-images.py` (Pillow required).

Future changes to versioned assets must also update their `?v=` release keys.
