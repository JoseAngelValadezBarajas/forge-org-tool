# FEAT-005 Projects, Project Overview and Board

The Product Owner approved the App Shell, Today, More, Inbox, New task and Upcoming. FEAT-003B and FEAT-004 are visually approved on the evidence recorded through `b9158f8`. FEAT-005 requires its own review.

| View | Figma original | Chromium side by side | 50% overlay | Difference | Measurements |
| --- | --- | --- | --- | --- | --- |
| Projects, Windows | [394:1083](reference/projects-windows.png) | [Comparison](certification/chromium-projects-windows-dark--side-by-side.png) | [Overlay](certification/chromium-projects-windows-dark--overlay-50.png) | [Diff](certification/chromium-projects-windows-dark--difference.png) | [Table](certification/measurements-projects-windows.md) |
| Projects, Android viewport | [394:1335](reference/projects-android.png) | [Comparison](certification/chromium-projects-android-dark--side-by-side.png) | [Overlay](certification/chromium-projects-android-dark--overlay-50.png) | [Diff](certification/chromium-projects-android-dark--difference.png) | [Table](certification/measurements-projects-android.md) |
| Overview, Windows | [394:1459](reference/overview-windows.png) | [Comparison](certification/chromium-overview-windows-dark--side-by-side.png) | [Overlay](certification/chromium-overview-windows-dark--overlay-50.png) | [Diff](certification/chromium-overview-windows-dark--difference.png) | [Table](certification/measurements-overview-windows.md) |
| Overview, Android viewport | [394:1608](reference/overview-android.png) | [Comparison](certification/chromium-overview-android-dark--side-by-side.png) | [Overlay](certification/chromium-overview-android-dark--overlay-50.png) | [Diff](certification/chromium-overview-android-dark--difference.png) | [Table](certification/measurements-overview-android.md) |
| Board, Windows | [394:1711](reference/board-windows.png) | [Comparison](certification/chromium-board-windows-dark--side-by-side.png) | [Overlay](certification/chromium-board-windows-dark--overlay-50.png) | [Diff](certification/chromium-board-windows-dark--difference.png) | [Table](certification/measurements-board-windows.md) |
| Board, Android viewport | [394:1892](reference/board-android.png) | [Comparison](certification/chromium-board-android-dark--side-by-side.png) | [Overlay](certification/chromium-board-android-dark--overlay-50.png) | [Diff](certification/chromium-board-android-dark--difference.png) | [Table](certification/measurements-board-android.md) |

The PNG files are original 1× exports from Figma MCP. [Node measurements](reference/nodes.json) combine Figma metadata bounds with the properties returned by Figma Design Context. Positions are relative to the parent. The comparisons use 1120 × 715 after cropping the Windows chrome and divider, and 390 × 794 after cropping the Android status bar and gesture indicator using the existing fidelity harness.

## Implementation and verification

1. Projects uses the existing workspace project list, project mutations and one planning overview per visible project. It uses one result for both progress and recent updates. The Inbox project keeps its persisted identity.
2. Project Overview uses existing project and planning reads and retains the Project, Epic and Work Item deep links. The existing model has no milestone entity. The milestone section shows an empty state.
3. Project and Epic Boards use the existing feature state and mutations. The project Board includes work without an Epic. The Epic Board is scoped by its route and opens the existing Story and Bug details.
4. The isolated API-backed fixture covers both viewports. The certification adds measured Chromium captures, theme and text-scale checks, full Chromium regression results and the rebuilt WebView2 host result. Visual approval of FEAT-005 belongs to the Product Owner.

Project progress uses the count of DONE Stories and Bugs divided by total Stories and Bugs from active Epics and the project's unassigned work. Work in archived Epics is excluded. Empty projects are 0%. Round once to the nearest integer and use that same value for the bar and label. The list reads fresh aggregates when opened after Board changes.

## Model and visual differences

- The project and Epic Boards share existing persisted states and item details. The project scope includes unassigned work. Column creation uses the existing initial status field in the SQLite and Supabase adapters. Epic archive and restore are absent from the existing write contract. Existing archived Epics can be read through Epics and their deep links.
- Recent activity orders stored Work Item and Epic update timestamps. It is available on desktop, matching the reference composition. The recent row opens the record. The frame depicts a completion control and action menu.
- The fixture produces 72%, 42%, 63% and 79% from actual item counts. Board card identifiers use the stored ID prefix with kind because the API has no sequential Story or Bug key. The installed shell shows the selected workspace, real provider and its existing navigation and icons.
- Settings and action disclosures retain project management, filters and accessible status moves. The mobile status selector has buttons and horizontal swipe. At intermediate desktop widths the Board region owns its horizontal scrolling.
- The packages remain pinned to CoreFoundry 1.3.0. The view reuses its V2 controls and existing product icons from the Figma assets. Progress thickness, row density and compact select sizing use local CSS variables. The public component contracts lack dedicated controls for the inline percentage position, the compact filter-chip presentation and the exact list row typography.

## Reproduce

```powershell
$env:FORGE_EVIDENCE_DIR = Join-Path (Get-Location) 'docs/evidence/feat-005-projects-planning/certification'
node tooling/e2e/run-playwright-isolated.mjs e2e/fidelity/planning-reference.spec.ts --project=chromium-desktop
npm run build
npm run tauri -- build --debug --no-bundle --config apps/desktop/src-tauri/tauri.conf.json
node tooling/e2e/capture-webview2.mjs docs/evidence/feat-005-projects-planning/certification --planning
```

[Theme and contrast report](certification/themes.json) · [Native Windows report](certification/native-webview2-report.json)

## Test results (final code)

| Suite | Result |
| --- | --- |
| Typecheck, ESLint, build | pass |
| Architecture, tokens, design-system checks; architecture tooling tests | pass (66/66) |
| Web unit tests | 468 passed, 8 skipped |
| API tests | 149 passed |
| Rust tests | 4 passed |
| Chromium full suite | 76 passed, 30 skipped, 0 failed |
| Rebuilt Tauri WebView2 host, `--planning` | all checks pass, including persistence after reload |

The 30 skipped Chromium tests are the legacy-contract and project-scoped specs that Playwright skips per project. Android native was not run (no device or emulator); mobile results are Chromium responsive emulation. One earlier full run had two 30 s timeouts under load (`capture-stress`, `planning-reference` text scaling). Both pass alone and in the next two full runs.

Fixes made during certification: Recent heading padding (2 px), mobile progress offset (1.7 px), the archived-workspace guidance text restored on Projects, and obsolete selectors in PA-ORG-001 (the filter panel stays open over the cards). The four earlier geometry specs (UX-03/04/05/10) pass in the full run.

The Product Owner's visual approval of FEAT-005 is still pending.
