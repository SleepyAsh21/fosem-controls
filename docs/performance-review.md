# Performance cleanup — 12 November 2026

The scope is performance and maintainability, with all existing content, images,
animation definitions, reveal timings, interactions, and layout preserved.

## Changes

- `motion.js` reads grid geometry once per observer batch, before writing reveal
  classes. The same 110ms column stagger and alternating row order remain.
- The solution router releases pending reveal observers before replacing old
  content, avoiding retained detached elements during repeated navigation.
- Statistics batch their geometry reads and coalesce resize notifications into
  one animation-frame update. The original number tracks, white-number mask,
  and 1270ms blue-fill animation are unchanged.
- Navigation caches its stable controls and page surfaces, skips redundant
  open/close updates, and measures open menu heights before writing them.
- Header scroll updates are coalesced and only change the class at the threshold.
- Parallax loading uses the same versioned URL as its CSS background, eliminating
  a duplicate download. IntersectionObserver replaces scroll-time geometry checks.
- `styles.css` remains the readable source. `npm run build:css` generates
  `styles.min.css` with CSS Tree, preserving every rule, keyframe, declaration,
  value and cascade order. There is no selector pruning or rule restructuring.
  Netlify runs the same build command. All six pages use the compact stylesheet
  and updated script cache versions.

## Measurements

| Check | Before | After |
| --- | ---: | ---: |
| CSS delivery, uncompressed | 207,640 bytes | 154,976 bytes |
| CSS delivery, local gzip estimate | about 37.4 KB | 27,466 bytes |
| Parallax image downloads per cold journey | 2 × 114,278 bytes | 1 × 114,278 bytes |
| Stat geometry reads for 20 queued resize events | 120 | 6 |
| Computed-style calls, desktop comparison journey | 92 | 80 |
| Computed-style calls, mobile comparison journey | 92 | 88 |

These are local byte counts and controlled browser checks, not a claim of a
particular Lighthouse score or percentage improvement in real-device frame rate.
Whole-page layout counts varied between runs because animations remained active.

## Preservation checks

- Original HTML matches on all six pages after normalizing delivery URLs.
- The parsed original stylesheet and compact stylesheet serialize identically,
  proving all CSS rules, values and ordering were preserved.
- At 1440px desktop and 390px mobile, section dimensions, text, reveal delays,
  transition durations and animation names match the baseline exactly.
- Fifteen of sixteen comparison screenshots are pixel-identical. The remaining
  desktop partner-row image differs only in the moving marquee's position.
- All nine carousel images, dots, desktop arrows and simulated mobile swipe
  handlers pass. Existing autoplay timings and transitions are unchanged.
- Desktop hover/keyboard navigation and mobile menus pass, including Escape.
- Number tracks finish on 5, 8 and 3. Desktop fill has intermediate values and
  reaches 100%; both original number tracks remain.
- Expand/collapse controls, all ten dynamic solution routes, home navigation,
  and all five static solution pages pass. No detached observed elements remain
  after repeated solution changes.
- Required-field validation and a mocked successful submission pass; no actual
  enquiry was sent. Reduced-motion behavior remains intact.
- No runtime errors or failed resources were found in the comparison journeys.
- Settled layouts and stat-fill alignment pass at 320, 375, 768, 769, 1024 and
  1920px, including resizing across the mobile/desktop breakpoint.

The original unrevealed contact form's 24px horizontal entrance temporarily
extends document scroll geometry by roughly 6px at 769px. This is present in the
baseline and has been preserved; the settled layout fits the viewport.

## Reproduction

```sh
npm run build:css
npm run check:css
python3 -m http.server 5511 --bind 127.0.0.1
node tools/performance-check.cjs http://127.0.0.1:5511 /tmp/fosem-optimization-after
node tools/interaction-check.cjs http://127.0.0.1:5511
```

Browser verification used Chromium desktop and touch emulation. Physical devices,
Safari and Firefox were not available for this run.
