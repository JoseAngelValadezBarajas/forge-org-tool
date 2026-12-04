# FEAT-003B + FEAT-004 evidence

Chromium (emulated viewports), locale es-MX, dark theme, clock pinned; not WebView2 or Android native.

- Screens: `inbox-*`, `new-task-*`, `upcoming-*` (`-windows` 1120x715, `-android` 390x794), produced by
  `apps/web/e2e/capture/capture-inbox-upcoming.spec.ts`, which also proves the flow Capture -> Inbox ->
  Organize -> date -> Upcoming -> Complete -> reload against a real API and database.
- Unit: 467 passed / 8 skipped; tsc, ESLint, architecture, feature-view-purity and V2-usage checks pass; web build.
- Full Chromium e2e: 58 passed, 24 skipped, 6 failed, all in `e2e/visual/detail-pages.spec.ts`
  (planning detail pages, UX-03/04/05/10: content x 273 vs a stale 268 reference). This batch does not touch
  those pages or the shell layout; the failures are not verified against the previous commit.

## Not done (open)

- Figma reference renders of the six new frames are not stored, so there are no side-by-side, overlay or
  difference images and no ±1 px geometry report for them; the DESIGN_FIDELITY_GATE is NOT claimed.
- Light / System / High Contrast captures, 320/360/375 px and enlarged-text runs, the Windows WebView2
  rebuild and Android native were not run for these screens.
