# FEAT-006 Work item and Review

FEAT-005 was approved visually by the Product Owner (recorded in the [fidelity gate](../../quality/design-fidelity-gate.md)). FEAT-006 requires its own review.

| View | Figma original | Chromium side by side | 50% overlay | Difference | Measurements |
| --- | --- | --- | --- | --- | --- |
| Work item, Windows | [395:916](reference/work-item-windows.png) | [Comparison](certification/chromium-work-item-windows-dark--side-by-side.png) | [Overlay](certification/chromium-work-item-windows-dark--overlay-50.png) | [Diff](certification/chromium-work-item-windows-dark--difference.png) | [Table](certification/measurements-work-item-windows.md) |
| Work item, Android viewport | [395:1096](reference/work-item-android.png) | [Comparison](certification/chromium-work-item-android-dark--side-by-side.png) | [Overlay](certification/chromium-work-item-android-dark--overlay-50.png) | [Diff](certification/chromium-work-item-android-dark--difference.png) | [Table](certification/measurements-work-item-android.md) |
| Review, Windows | [395:1234](reference/review-windows.png) | [Comparison](certification/chromium-review-windows-dark--side-by-side.png) | [Overlay](certification/chromium-review-windows-dark--overlay-50.png) | [Diff](certification/chromium-review-windows-dark--difference.png) | [Table](certification/measurements-review-windows.md) |
| Review, Android viewport | [395:1379](reference/review-android.png) | [Comparison](certification/chromium-review-android-dark--side-by-side.png) | [Overlay](certification/chromium-review-android-dark--overlay-50.png) | [Diff](certification/chromium-review-android-dark--difference.png) | [Table](certification/measurements-review-android.md) |

The PNG files are original 1× exports from Figma MCP (file `r10szKLgiIPVi2NBmbjTpm`). Windows comparisons use 1120 × 715 after cropping the window bar; Android uses 390 × 794 after cropping the status bar and gesture area, with the existing fidelity harness. The fixture is created through the real API in an isolated workspace: one Story in CoreFoundry / Component Library V2 with three criteria (two marked), and two items in Verify (Forge: 3 of 4 criteria; CoreFoundry: 2 of 3).

All geometry rows are within ±1 CSS px ([Windows work item](certification/measurements-work-item-windows.md), [Android work item](certification/measurements-work-item-android.md), [Windows review](certification/measurements-review-windows.md), [Android review](certification/measurements-review-android.md)). Typography rows check the heading at 30/600 (28 on a phone).

## Work item

- User Story and Bug stay the persisted entities. The identifier is `US-` or `BUG-` plus the first eight characters of the stored id (uppercase) because the model has no sequential key.
- **Status** and **Priority** are editable and persisted; the page reads the stored item again after each change. **Project** and **Type** cannot change after creation, so they are values, not controls. The primary action follows the status: Backlog or Ready → *Iniciar trabajo*; In Progress → *Enviar a Verify*; Verify → *Marcar como Done* (secondary: *Devolver a In Progress*); Done → none. Archived items have no actions.
- Preserved, inside "Más detalles" (open by default for Bugs) and the criterion `⋯` menu: criteria edit, reorder, delete and add; tasks (status, rename, delete with Undo, reorder, import/export); dependencies; Bug reproduction (steps, expected, actual) and screenshot upload/delete; notes, goal and tags; the edit dialog; navigation to the Board, the Epic and the transfer pages.
- Story attachments are not supported by the API (screenshots belong to Bugs). A Story's attachments row says so on Windows; the phone frame shows only the row title and "+ Añadir".

## Review

- Standalone page at `/review`. The legacy `/?view=verify` link redirects to it. It is reachable from the sidebar (with the counter), More and the Insights "Atención" list.
- **Pendientes** = work items in status Verify, the same rule as the shell counter and the Verify view. Most recently updated first. Each card shows the criteria marked so far, read once per listed item (no per-item polling).
- The second tab is **Completados** (status Done). The frame says "Verificados"; the model keeps no record of who verified what or when, and criteria are marked by hand, so the product never claims verification. The card text says "criterios marcados", not "verificados".
- On a phone the frame has the two tags only; the filter button, the section heading and the longer help text are replaced exactly as drawn. The project filter remains on Windows. This is a limitation for phones, noted below.

## Acceptance criterion mark (visual correction after review)

Figma 395:913 (instance of the criteria in 395:916 and 395:1096) draws the mark as a 20 px Inter Medium text glyph in the muted text colour: `○` when pending and `✓` when satisfied, 10 px before a 13/400 label in the text colour, in a 36 px row. There is no container, no fill and no orange. The first implementation used `CheckboxV2` (a filled box); it is replaced by `AcceptanceCriterionControl` (`features/planning/components/CriterionItem`):

- A native `<input type="checkbox">` carries the semantics: role, checked state, Space to toggle, focus, `disabled` for archived items. Its box is invisible; a 44 × 44 px area around the mark is the touch target (measured: 44 × 44).
- The drawn mark is an 18 × 20 SVG: a circle (diameter 12.5, stroke 1.5) or a check, `currentColor` = `--forge-text-muted`; forced-colors mode uses `CanvasText`. The focus ring is the 2 px accent outline used elsewhere.
- The label starts 28 px after the row (measured 28 px on both Windows and Android); typography is Inter 13/400.
- It is specific to the criteria of a Work item, not a generic checkbox. `CheckboxV2` cannot express this appearance through its public API (inventory in [FEAT-007](../feat-007-insights-settings/README.md#corefoundry-limitations-inventory-feat-001-to-feat-007)).

Verified: unit tests (circle/check, checked state, disabled on archived), e2e (pointer and keyboard toggle, counter 0/2 → 1/2 → 2/2 → 1/2, persistence after reload, 44 px target, no overlap between mark and text), the geometry tables, the five theme configurations (no contrast failures) and text at 1×, 1.5× and 2× from 320 to 1120 px without overflow.

## Justified differences from the frames

| Difference | Why |
| --- | --- |
| "criterios marcados" and "Completados" instead of "verificados" / "Verificados" | Honest semantics (rule 8): manual marks are not verification. |
| Identifier is `US-` + id prefix | No sequential key exists in the model. |
| Criterion marks are drawn by `AcceptanceCriterionControl` (SVG circle and check) instead of the frame's `○` / `✓` text glyphs | The glyphs depend on a fallback font; the drawn mark has the same size and colour. |
| "+ Añadir criterio", the criterion `⋯` menu and the "Más detalles" section | Required to keep criteria management, tasks, dependencies, Bug evidence and archived rules. |
| Status and Priority are dropdowns with the V2 select chevron | They are real controls. |
| Real workspace name, provider and account initial in the chrome; shell search on phones | Real context; see the earlier register. |
| Windows breadcrumb "Workspace / Projects / Work item" shows the real workspace; the phone header is the frame's back link | Real context. |
| Textual mix of Spanish (frame copy) and English (existing labels such as "Work item", "Review", "Estado: In progress") | No localisation exists; proposed for FEAT-008. |

## Test results (final code)

| Suite | Result |
| --- | --- |
| Typecheck, ESLint (frontend, Python, Rust clippy), Prettier, build | pass |
| Architecture, tokens, design-system checks; architecture tooling tests | pass (66/66) |
| Web unit tests | 486 passed, 8 skipped |
| API tests | 149 passed |
| Rust tests | 4 passed (plus 8 in the desktop crate) |
| Chromium full suite | 89 passed, 33 skipped, 0 failed (the 76 earlier specs plus 13 new) |
| Rebuilt Tauri WebView2 host, `--planning` | all checks pass: Work item, Review, Insights and Settings read the native state |

Android native was not run (no device or emulator); mobile results are Chromium responsive emulation at 390 × 794.

Fixes made during certification: pages sit 2 px higher (`margin-top: -2px`, as Inbox and Upcoming); the criteria mark overlapped the first letter of each criterion (the 44 px target of the checkbox is now offset around the 20 px box); the identity row wraps instead of overflowing at 320 px with a long identifier; the fixed status bar covered elements scrolled to the bottom of long pages (`scroll-padding-block-end`). Specs of the previous Work item layout (UX-04, UX-05, PA-PLAN-004, PA-TASK-001, PA-TRN-003, PA-TODAY-004, PA-SHELL-04/06, PA-A11Y-01) were updated to the new structure; their assertions on persistence were kept.

New specs: `e2e/planning/work-item-review-insights.spec.ts` (create → criteria → Send to Verify → Review → Done → reload, counters follow; Bug reproduction; empty workspace; workspace isolation; Settings rows and theme persistence) and `e2e/fidelity/work-review-insights-settings.spec.ts` (eight frames with measurements, five theme configurations with contrast, widths 320/360/375/390/1120 at text 1×/1.5×/2×).

## Reproduce

```powershell
$env:FORGE_EVIDENCE_DIR = Join-Path (Get-Location) 'docs/evidence/feat-006-work-items-review/certification'
node tooling/e2e/run-playwright-isolated.mjs apps/web/e2e/fidelity/work-review-insights-settings.spec.ts --project=chromium-desktop
npm run build
npm run tauri -- build --debug --no-bundle --config apps/desktop/src-tauri/tauri.conf.json
node tooling/e2e/capture-webview2.mjs docs/evidence/feat-006-work-items-review/certification --planning
```

The run writes the four frames of FEAT-007 to the same directory; they are kept in the [FEAT-007 directory](../feat-007-insights-settings/README.md). [Theme and contrast report](certification/themes-feat-006-007.json) (dark, light, high contrast, system light and system dark; zero contrast failures) · [Native Windows report](certification/native-webview2-report.json)

The Product Owner's visual approval of FEAT-006 is pending.
