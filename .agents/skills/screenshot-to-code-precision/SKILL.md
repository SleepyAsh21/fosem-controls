---
name: screenshot-to-code-precision
description: Recreate a UI from screenshots, mockups, reference images, or screen recordings as accurate, runnable frontend code. Use when asked to convert a visual reference into HTML/CSS, React, Next.js, Vue, Tailwind, or an existing project's UI; prioritize visual fidelity, real assets, responsive behavior, and screenshot-based iteration.
---

# Screenshot-to-Code Precision

Turn a visual reference into a working implementation that matches its observable design as closely as the available evidence allows. Treat this as a reverse-engineering task, not an invitation to redesign.

## Operating rules

- **Reference first.** Match the supplied reference before adding polish or changing the design. Do not invent new sections, interactions, gradients, cards, or decorative effects.
- **Preserve the project.** Inspect the existing repository and use its framework, package manager, conventions, and components unless the user explicitly asks for a new stack. Avoid replacing working infrastructure.
- **Evidence over guesses.** Separate visible facts from uncertain details. If an essential input is missing, ask one focused question; otherwise proceed with clearly stated, conservative assumptions.
- **Real assets before approximations.** Reuse provided logos, photos, icons, fonts, and assets. Never draw a fake logo or replace a recognizable image with an unrelated placeholder if the real asset is available.
- **Runnable result.** Implement the page, run the available checks, launch it if possible, inspect it visually, and fix meaningful mismatches. Do not claim visual verification if no browser or screenshot was actually inspected.
- **No false precision.** Do not claim pixel-perfect accuracy without a measured comparison. Aim for the closest defensible match and disclose any limitation.
- **Keep scope narrow.** Implement the referenced screen and necessary supporting behavior. Do not refactor unrelated areas or introduce dependencies without a reason.

## Inputs to identify

At the start, determine:
1. Reference type: screenshot, multiple screenshots, mockup, Figma export, or recording.
2. Target: existing page/component or a new page.
3. Available viewport dimensions and device context, if known.
4. Required stack and existing project conventions.
5. Whether the reference represents one static state or a flow with multiple states.
6. Which assets are supplied and whether external assets are allowed.

If the user provides only a screenshot, do not block on every unknown. Infer a sensible initial viewport from the image dimensions and begin.

## Procedure

### 1. Inspect before editing

- List the relevant project files and read the package manifest, app entry points, routes, styles, and existing components.
- Identify the framework, build command, package manager, and existing UI library.
- Locate assets and fonts before writing new markup. Search filenames and inspect image dimensions/thumbnails where tools allow.
- Determine the smallest set of files that can implement the target.
- Do not overwrite or delete user work. If the target page already exists, modify it in place unless there is a clear reason not to.

### 2. Read the reference like a specification

Inspect the whole image first, then divide it into visual regions:
- page/background and overall container;
- header, navigation, and fixed/sticky elements;
- primary content columns and alignment;
- cards, forms, tables, sidebars, and repeated components;
- typography hierarchy and line wrapping;
- imagery, icons, borders, shadows, and separators;
- spacing, padding, gaps, corner radii, and visible overflow;
- controls and interaction states that are actually shown.

Record approximate geometry using normalized proportions when exact pixel dimensions are unknown. Note the image's aspect ratio and likely viewport. Distinguish:
- **Observed:** directly visible in the reference.
- **Inferred:** likely behavior or styling not directly shown.
- **Unknown:** cannot be established from the reference.

Do not infer unseen page sections or mobile layouts as facts. Make responsive behavior robust while preserving the reference's desktop composition.

### 3. Build a compact visual specification

Before implementation, create a short internal checklist:
- viewport size and page bounds;
- major region widths/heights and alignment;
- content max-width and horizontal margins;
- spacing scale and repeated gaps;
- font family, weights, sizes, line heights, and letter spacing;
- color palette, background, borders, shadows, and radii;
- image crop, aspect ratio, object-position, and overlays;
- interaction states and responsive changes.

Use CSS variables/design tokens for repeated values. Prefer consistent measurements over unrelated one-off guesses. Match the largest geometry first; tiny icon details come later.

### 4. Choose implementation strategy

- Follow the existing stack. If there is no project and no stack preference, choose the simplest stack that can faithfully render the reference; do not add a framework merely for fashion.
- Use semantic HTML and accessible controls. Use the existing icon library if present; otherwise use an available local/SVG icon only when appropriate. Avoid emoji as UI icons.
- Reuse existing components and design tokens where they match. Do not force a component abstraction for a one-off element.
- Keep content, styling, and behavior organized in the project's conventions.
- Use real text for text visible in the screenshot; do not bake text into images.
- Use supplied assets at their natural aspect ratio unless the reference clearly crops them. Set `object-fit` and `object-position` deliberately.
- Do not use a screenshot as the page background or create a single image that merely imitates the UI. Build real DOM elements.
- Avoid arbitrary absolute positioning for the whole page. Use grid/flexbox and normal flow; reserve absolute positioning for overlays and elements that visibly require it.
- Avoid excessive fixed pixel heights that break when text wraps. Use minimum heights and responsive constraints where appropriate.
- Match visible text as closely as readable. If text is illegible, use a clearly plausible short substitute rather than pretending it was transcribed exactly.

### 5. Implement in fidelity order

Work in this order, because errors in early layers cause the largest visual mismatch:
1. Page frame, background, overall width, and major layout.
2. Header/navigation and primary columns.
3. Component dimensions, alignment, spacing, and repetition.
4. Typography and line wrapping.
5. Correct images, logos, icons, and crop positions.
6. Borders, shadows, radii, subtle colors, and micro-details.
7. Responsive behavior and interactive states.

Keep the first pass simple. Avoid spending time tuning shadows while the content column is the wrong width.

### 6. Make behavior real

- Identify controls shown in the reference and implement only behavior supported by the request or clearly implied by the UI.
- Buttons should perform their stated action; links should navigate to a meaningful destination; inputs should accept input and show appropriate states.
- Do not invent backend APIs, authentication, payment processing, or persistent storage. If the project has no backend, create a safe frontend-only interaction or clearly mark the integration point.
- For multiple screenshots or a recording, map the observed screens to states and transitions. Preserve labels and navigation order.
- Use accessible labels, keyboard focus, and native semantics. Do not sacrifice basic accessibility to imitate a visual detail.

### 7. Run and inspect

When the environment supports it:
- Install dependencies only if necessary and consistent with the lockfile.
- Run the existing development server using the project's documented command.
- Open the page in a browser at the reference viewport.
- Capture a screenshot and compare it side-by-side with the reference.
- Check at least the reference viewport and one narrower viewport. If the reference is mobile, also check a wider viewport.
- Inspect console errors, failed asset requests, overflow, clipping, and font-loading problems.

If browser automation or screenshot capture is unavailable, run the available build/lint/type checks and state that visual comparison could not be performed.

### 8. Compare and refine systematically

Compare in this order:
1. **Silhouette:** Does the page's overall shape and density match?
2. **Geometry:** Are major boundaries, widths, heights, and alignment close?
3. **Typography:** Do line breaks, weights, sizes, and baselines match?
4. **Assets:** Are the same images/logos used with the right crop?
5. **Surface:** Are colors, borders, radii, and shadows similar?
6. **States:** Do visible hover, active, selected, disabled, or expanded states match?

For each iteration:
- Name the three largest visible mismatches.
- Fix those mismatches only.
- Capture and inspect a new screenshot.
- Repeat until the remaining differences are minor, the environment prevents further verification, or the user asks to stop.

Do not make random CSS changes. Change one coherent group of variables or layout rules at a time so cause and effect remain clear.

### 9. Handle responsive design carefully

- Treat the supplied viewport as the source of truth for the primary screenshot.
- Preserve desktop proportions at desktop widths; do not make the layout overly fluid if the reference uses a constrained content width.
- Add breakpoints where the layout genuinely needs to change, not for every component.
- Prevent horizontal overflow, clipped controls, and unreadable text.
- When mobile references are absent, make reasonable responsive adaptations without claiming they were shown in the source.
- Use `min()`, `max()`, `clamp()`, grid, and flexbox where they improve stability; do not use them to avoid measuring the reference.

### 10. Finish cleanly

- Remove temporary debug styles, unused imports, dead code, and accidental placeholders.
- Keep changes limited to the task.
- Run the relevant build, lint, or type checks and report the actual results.
- Summarize files changed, how to run the page, which checks passed, and any remaining visual uncertainty.
- Never say “pixel-perfect,” “fully tested,” or “verified” unless the corresponding checks were actually performed.

## Asset and image policy

- Search local assets before using the network.
- If an image in the reference is available in the project, use it rather than generating or downloading a substitute.
- If an image is missing, prefer a user-approved asset source or an appropriate placeholder that preserves dimensions and composition. Do not silently hotlink random images.
- Preserve logos and branded marks accurately when supplied. Do not redraw them from memory.
- Avoid unnecessary external dependencies, remote fonts, or remote image URLs that may fail in production.

## Special cases

### Multiple references
Use the references together. Identify shared design tokens and differences between pages. Do not assume every difference is intentional; preserve visible differences unless the user asks for unification.

### Screenshot of an existing website
Recreate the visible design, not the original site's hidden source code. Do not bypass authentication, paywalls, or access controls. Treat the screenshot as a visual reference, not proof of permission to copy proprietary assets.

### Existing application
Do not scaffold a new application over an existing one. First identify its routing, shared layout, styles, and conventions, then implement the target in the narrowest appropriate location.

### Screen recordings
Extract key frames and note the visible sequence of actions and resulting states. Implement only transitions supported by the recording or user requirements. Do not infer backend logic from animations alone.

### Missing or low-quality references
If the image is cropped, blurry, or low-resolution, match what is observable and state which details remain uncertain. Do not fabricate exact copy, measurements, or assets.

## Pitfalls and fixes

- **Page looks “close” but not accurate:** Fix container width, region proportions, and spacing before decorative details.
- **Text wraps differently:** Verify font, font weight, content width, line-height, and letter spacing in that order.
- **Images feel wrong:** Check the actual asset, aspect ratio, `object-fit`, `object-position`, and crop container.
- **Layout drifts at other sizes:** Remove brittle fixed widths/heights; use constrained containers and deliberate breakpoints.
- **Build breaks after edits:** Read the first meaningful error, fix the root cause, then rerun the same check.
- **Styles conflict:** Inspect cascade order, specificity, inherited styles, and global resets before adding overrides.
- **Too many changes at once:** Revert speculative edits and fix the three largest mismatches in small iterations.
- **No screenshot comparison available:** Do not pretend it happened; use build checks and ask the user to provide a screenshot or enable a browser workflow if needed.

## Efficiency rules

- Inspect existing files and assets once; keep a short map of relevant paths.
- Avoid rereading unrelated files or changing dependencies without evidence.
- Use one primary implementation pass followed by targeted visual iterations.
- Prefer shared tokens and component-level fixes over repeated local overrides.
- Stop when the major layout, typography, and assets match closely and remaining differences are minor or cannot be verified with available tools.

## Final verification checklist

- [ ] Correct page/component and project stack were used.
- [ ] Main structure and proportions match the reference.
- [ ] Typography, spacing, colors, and imagery were deliberately checked.
- [ ] No screenshot was used as a flat page background.
- [ ] Visible controls work or their missing integration is explicitly identified.
- [ ] No obvious overflow, clipping, or broken assets at checked widths.
- [ ] Build/lint/type checks were run where available and results are reported honestly.
- [ ] Browser screenshot comparison was performed, or its absence is clearly disclosed.
- [ ] No unrelated files or functionality were changed.
