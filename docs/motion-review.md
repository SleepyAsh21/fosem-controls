# Fosem motion restoration and enhancement

Full review, 10 November 2026. Scope: restoring the Countries served, Years of expertise, and Regional offices animations; restoring distinct reveal types; adding more expressive motion to the homepage and five solution pages. Existing plain CSS and vanilla JavaScript remain the styling and behavior systems.

The user's request to restore the original stat animation takes precedence over the skill's default preference for short hover transitions. Its original 1270ms blue-fill timing is retained.

## Coverage

| Category | Evidence inspected | Result |
| --- | --- | --- |
| Typography | Number tracks, tabular figures, heading wrappers | Rolling digits settle on 5, 8+, and 3. Text and heading semantics retained. |
| Surfaces | Stats fill/mask, service image frame and Maintenance crop | Original stats treatment restored; Maintenance remains edge to edge. |
| Animations | Directional transforms, grid ordering, image sweep, hover reversal, reduced motion | Expressive reveal variants restored; bespoke stats transition isolated. |
| Icons | Existing arrow and icon markup | No icon changes; existing static cues retained. |
| Performance | Observer lifecycle, transition properties, one-shot image sweep | No new dependency or scroll loop. Reveal observer still unobserves settled content. |

## Findings addressed

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| MEDIUM | `styles.css` shared `.motion-reveal` selectors | Shared transition list overrode `--stat-fill-progress`, causing the original fill to snap | Shared entrance styles exclude `.mv-stat`; original registered-property transition and rolling-number tracks remain in control | Preserve the requested custom interaction and smooth interruption. |
| MEDIUM | `styles.css` directional reveal variants | Most elements used the same short upward movement | Left/right entrances, scale-in, alternating expertise direction, 30px desktop/22px mobile vertical travel; horizontal travel reduced on mobile | Restore visual variety and the requested more expressive entrances. |
| LOW | `assets/js/motion.js` | Uniform 80ms left-to-right grid stagger | Responsive 110ms stagger with alternating service-row order; existing section delays retained up to 300ms | Reintroduce the wave across the services grid while adapting to current column count. |
| LOW | `styles.css` heading and image rules | Shortened title reveal and 3.5% image settle | Full 104% masked heading entrance; 6.5% image settle over 1100ms; Maintenance crop exempt | Restore stronger reveal character without changing layout or the chosen photo crop. |
| LOW | `styles.css` service image pseudo-element | No entrance highlight | Soft, one-time diagonal light sweep within each image frame, ending fully transparent | Add a playful detail suited to the technology imagery without continuous flashing. |
| LOW | All six HTML pages | Previous cached motion release | Updated stylesheet and motion-script URLs | Returning visitors receive the corrected behavior. |

## Considered but rejected

| Location | Candidate | Rejected because |
| --- | --- | --- |
| Statistics | Replace the fill with a new bounce | The user explicitly requested the original animation. |
| Service photos | Repeat the light sweep indefinitely | Repetition would compete with reading; one pass gives the reveal its character. |
| Entire page | Scroll hijacking or pointer-driven card tilt | Native scrolling and predictable cards fit the site better. |

## Verification

- `node --check assets/js/motion.js`: passed.
- `node /tmp/fosem-expressive-motion-check.cjs`: all three counter tracks reach the correct target; exact fractional font-size positions checked; every stat has intermediate blue-fill values, settles at 100%, and reverses smoothly. Original white-number mask inspected in a screenshot.
- Same test: directional start transforms, alternating row delays `[0,110,220]` and `[220,110,0]`, single image sweep with transparent completion, and reduced-motion behavior passed. No runtime errors.
- `node /tmp/fosem-motion-check.cjs`: desktop/mobile scroll visibility, image crop, footer, overflow, hover reversal, card expansion, dynamic solution navigation, five static solution pages, responsive resizing, and live reduced-motion preference checked with time for the longer sequence to settle.
- Slow-motion visual check: Chromium playback reduced to 10%, with a screenshot of the directional service entrance in progress.
- Existing empty-form, busy/success, keyboard-focus, and no-JavaScript checks were performed in the preceding motion release; these paths were not changed in this follow-up.

Not verified: Safari/Firefox, physical touch devices, and instrumented frame-rate profiling.

Verdict: **Approve** for the inspected scope, with the cross-browser/device/performance limitations above.
