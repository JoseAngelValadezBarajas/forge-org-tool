# Design fidelity gate

Status: permanent specification. Introduced by DESIGN-FIDELITY-001 for the adaptive app shell and
applicable to every screen that has a Figma frame.

The functional gate asks "does it work". This gate asks "does it look and read as designed". It does
not replace the functional gate, and the final visual approval belongs to the Product Owner, not to
the author of the change.

## Rules

1. **Figma is the visual source of truth.** File `r10szKLgiIPVi2NBmbjTpm`. Code that disagrees with
   a frame is a defect or a registered difference; the frame is never edited to match the code.
2. **Node IDs per screen** are listed in the table below and used in tests, evidence names and
   reports.
3. **Deterministic fixtures.** A comparison runs against a seeded isolated workspace, the dark theme
   unless the theme is the subject, a fixed viewport and a fixed text scale. Dynamic content (dates,
   user data, counts) is expected to differ and is listed, not hidden.
4. **Equivalent conditions.** Reference and implementation are captured at the same viewport, theme
   and text scale. The viewport is the frame's content area; native window controls and OS status
   bars are not simulated (Tauri and Android draw them).
5. **Comparisons are made by eye and by geometry, never by one number.** Every review contains:
   - the reference and implementation screenshots side by side;
   - a difference overlay when the two are aligned (`mix-blend-mode: difference`);
   - geometry assertions for key elements (widths, heights, radii, paddings, touch targets);
   - a review of colour, typography, iconography, spacing and hierarchy;
   - the register of justified differences.
     A global similarity percentage may be reported as context but is never an acceptance criterion.
6. **Differences are classified.** Font rendering, native controls and dynamic content may be
   documented and accepted by the reviewer. A change of composition, identity or hierarchy needs
   Product Owner approval before it is accepted.
7. **No baseline is regenerated to turn a failure green.** Visual baselines change only after a
   human has approved the new look, and the approval is recorded in the pull request.
8. **Evidence is separated by what it ran on.** Names and reports say which one:
   - `chromium-*`: Chromium with an emulated viewport. Layout and colour, not a device.
   - `native-webview2-*`: the Tauri host on Windows WebView2.
   - `android-*`: a real device or emulator. Only these may be called Android evidence.
     Anything not run is reported as not run.
9. **Tokens, not hex values.** Colours come from CoreFoundry roles, `--forge-*` tokens or a
   documented scoped theme (see `apps/web/src/app/shell/navigationTheme.ts`). A fidelity fix never
   forks, copies or substitutes a CoreFoundry component. If the public contract cannot express the
   design, the limitation is documented and proposed to CoreFoundry.

## Frames

| Screen                              | Node                                 | Viewport                                             | Implementation evidence                                                                        |
| ----------------------------------- | ------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Windows Today                       | `390:23`                             | 1120x715 (760 less 44 px window bar and its divider) | `docs/evidence/design-driven-002/windows-today*`, `native-webview2-*`                          |
| Android Today                       | `390:180`                            | 390x844                                              | `chromium-android-today-390x844*`                                                              |
| Android More                        | `395:2048`                           | 390x844                                              | `chromium-android-more-390x844*`                                                               |
| Product Evolution page              | `389:107`                            | reference                                            | overview of the three frames above, read for intent                                            |
| Windows Projects / Overview / Board | `394:1083` / `394:1459` / `394:1711` | 1120 × 715                                           | [FEAT-005 original renders and measurements](../evidence/feat-005-projects-planning/README.md) |
| Android Projects / Overview / Board | `394:1335` / `394:1608` / `394:1892` | 390 × 788 after cropping OS chrome                   | [FEAT-005 original renders and measurements](../evidence/feat-005-projects-planning/README.md) |
| Windows Work item / Review          | `395:916` / `395:1234`               | 1120 × 715                                           | [FEAT-006 renders and measurements](../evidence/feat-006-work-items-review/README.md)          |
| Android Work item / Review          | `395:1096` / `395:1379`              | 390 × 794 after cropping OS chrome                   | [FEAT-006 renders and measurements](../evidence/feat-006-work-items-review/README.md)          |
| Windows Insights / Settings         | `395:1469` / `395:1775`              | 1120 × 715                                           | [FEAT-007 renders and measurements](../evidence/feat-007-insights-settings/README.md)          |
| Android Insights / Settings         | `395:1649` / `395:1938`              | 390 × 794 after cropping OS chrome                   | [FEAT-007 renders and measurements](../evidence/feat-007-insights-settings/README.md)          |

## Product Owner approvals recorded

| Scope                                                                                                       | Approval                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App Shell, Today, More, Inbox, New task, Upcoming (FEAT-003B, FEAT-004)                                     | Approved by the Product Owner on the evidence recorded through `b9158f8`.                                                                                                     |
| FEAT-005 Projects, Project Overview and Board                                                               | Approved visually by the Product Owner on the evidence of `47e60d7` (PR #50). Recorded here.                                                                                  |
| FEAT-006 Work item and Review, FEAT-007 Insights and Settings, and the acceptance criterion mark correction | Approved by the Product Owner on the evidence of `a363844` (PR #50). FEAT-001 to FEAT-007 are visually approved and the visual and functional scope of Forge 0.2.0 is frozen. |

## How to run

```
FORGE_EVIDENCE_DIR=docs/evidence/design-driven-002 \
  node tooling/e2e/run-playwright-isolated.mjs e2e/fidelity --project=chromium-desktop
```

`apps/web/e2e/fidelity/design-fidelity.spec.ts` asserts the geometry and token checks and writes the
screenshots, side-by-side and overlay images. The Figma renders it compares against live in
`docs/evidence/design-fidelity-001/reference/` (exported from the frames above, unmodified). The
WebView2 run drives the debug Tauri host over the WebView2 debug port with an isolated profile and
data; it is a manual script, not part of CI.

## Method (DESIGN-DRIVEN-002)

`apps/web/e2e/fidelity/design-fidelity.spec.ts` measures the reference fixture against coordinates
derived from the node properties (`get_design_context`), not from screenshots: the clock is pinned to
Thursday 3 December, the workspace is named `Workspace`, and only the frames' four tasks and projects
exist (created through the real API). Fixed elements must be within ±1 CSS px. Computed typography
(family, size, weight, line-height, letter-spacing) and `document.fonts` are recorded per frame. It
writes `measurements-*.md` (expected vs observed coordinates), `*--side-by-side.png`,
`*--overlay-50.png` and `*--difference.png`. Only the native chrome of the frame is cropped from the
reference (window bar, phone status and gesture areas); nothing is simulated in the app. Chromium runs
with `--disable-lcd-text` so text antialiasing is greyscale like the Figma renderer.
`design-stress.spec.ts` is a separate fixture (undated, future and overdue work, twelve projects, long
names, 1.5x and 2x text, 320 px, empty workspace); it never feeds the pixel comparison.

CoreFoundry 1.3.0 exposes `--cf-v2-navigation-item-*`, `--cf-v2-list-item-*` and
`--cf-v2-checkbox-*` geometry variables. They are internal (not part of the documented contract), so
they are set in four places (`AppSidebar.module.css`, `BottomNavigation.module.css`,
`MoreView.module.css`, `TodayPage.module.css`); the measured test fails if an upgrade moves a result.
`.sidebar .item` (specificity 0,2,0) used to override `.projectItem` (0,1,0), which left project rows
at 37 px and 13 px; it is now `.sidebar .projectItem`.

## Register of residual differences (DESIGN-DRIVEN-002)

All geometry rows of `measurements-*.md` are within ±1 px. What remains:

| Difference                                                                                                                             | Evidence             | Why / proposal                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Icons look smaller than in the Figma render                                                                                            | side-by-side         | Figma places 24 px vectors in 14 to 22 px frames without scaling, so its render draws them 24 px and offset. The product uses the frame sizes (16, 14, 20...), measured on the rendered SVGs. PO to confirm the intent.                                                                                                                                               |
| Text ink is about 1.3x denser than the Figma render on bright 13 to 14 px text                                                         | `windows-today`      | Not font weight: `document.fonts` loads Inter 400/500/600/700, computed weights match the frame, and text advance widths match (215 px for the first title, Medium 215.1, Regular 212.6). Weight 400 still renders denser than the frame's Medium, with three Chromium rendering flags. It is the rasteriser (DirectWrite vs Figma). No CSS compensation was applied. |
| `FORGE` mark letter colour in light mode                                                                                               | light capture        | The frame fixes `#111315`; light mode uses the page background token.                                                                                                                                                                                                                                                                                                 |
| FAB plus is `#111315`, the frame draws `#f5f3ee`                                                                                       | `android-today`      | `#f5f3ee` on copper is 2.5:1, below the 3:1 non-text minimum; the dark glyph is 6.6:1. PO decision.                                                                                                                                                                                                                                                                   |
| Capture border `#30363d` is 1.5:1 (dark) and 1.3:1 (light)                                                                             | `themes-contrast.md` | It is the frame's border token and the only boundary of the field. Kept for fidelity; High contrast uses the V2 outline (16:1). PO decision.                                                                                                                                                                                                                          |
| Active `More` cell label is copper; frame `395:2048` keeps it muted                                                                    | `android-more`       | `390:180` draws the active label copper; the frames disagree, the implementation follows `390:180`.                                                                                                                                                                                                                                                                   |
| Spanish copy in the frames, English in the product; date is lower case (`jueves`)                                                      | all                  | No localisation exists; the clock and locale are pinned only so the date is the frame's.                                                                                                                                                                                                                                                                              |
| Real workspace name where the frame says `Workspace`; account `JA` replaced by the workspace initial; extra search on the phone header | headers              | Real context; no user profile; search access is required.                                                                                                                                                                                                                                                                                                             |
| Projects sorted by name (`AutoFund, CoreFoundry, Forge, FormiAI`); frame lists three in another order                                  | sidebar              | The API orders projects; `Forge` exists because a frame task belongs to it.                                                                                                                                                                                                                                                                                           |
| Inbox count 2 is not reproduced                                                                                                        | sidebar              | It needs two undated tasks, which the approved Today grouping lists under `NO DATE`; the frames omit that group. Grouping is not changed without PO approval.                                                                                                                                                                                                         |
| `Views` menu, search and workspace chevron in the headers                                                                              | headers              | Relocated filters and the real workspace switcher.                                                                                                                                                                                                                                                                                                                    |
| More storage shows `Local DB` / `Local`                                                                                                | `android-more`       | The real provider. (Insights is a page since FEAT-007.)                                                                                                                                                                                                                                                                                                               |
| Rounded corners of the frames, `Local workspace` wording, window controls                                                              | frames               | Native window; the status bar shows the real provider.                                                                                                                                                                                                                                                                                                                |
| High contrast: `data-hc-bridge` compositions read V2 roles; other pages keep V1 tokens                                                 | `themes-contrast.md` | Scoped on purpose; text 13:1 or better, outlines 16:1 in the slice.                                                                                                                                                                                                                                                                                                   |

## CoreFoundry theming limitation

`NavigationItemV2` paints its active state with the `primaryContainer` role. The Forge preset
resolves it to a saturated brown in dark mode (`#723600`), stronger than the design's copper tint.
The shell overrides `primaryContainer`, `onPrimaryContainer` and `onSurface` for the navigation
only, through a nested `ThemeScope` fed by a derived theme (`navigationTheme.ts`, validated with
`validateTheme`). Two limits of the public contract:

- `#9ea5ad` cannot be set as `onSurfaceVariant`: `validateTheme` rejects it (3.76:1 on
  `surfaceVariant`), so inactive labels use `--forge-text-muted`.
- The item geometry variables are internal.
- `TextInputV2` has no adornment slots, so the capture field is a native input inside the form
  (leading `+`, trailing `↵`). Proposal: documented `startAdornment`/`endAdornment` slots.
- `CheckboxV2` paints its box with `surface-container`; the outline-only circle of the frame needs
  that role set to transparent in the row scope. Proposal: a documented `appearance="outline"`.
- `ListItemV2` fixes `line-height` at 1.3 and 1.35 and draws a `ChevronRight` of its own; the More
  rows use the end slot for the frame's chevron and override the line height. Proposal: documented
  `chevron` slot and `line-height` token.
- `forge-icons` 1.3.0 geometry differs from the frames (see the visual contract). Proposal: publish
  the frame geometry.
- Impact on other products: none of these are changed here; the proposals are additive.

Proposal for CoreFoundry (not done here, requires authorization): a documented `NavigationItemV2`
selected-state role (for example `navigationSelected`/`onNavigationSelected`) and documented
geometry tokens for density.

## Verdicts

A report states two separate verdicts:

- `FUNCTIONAL_GATE`: PASS, PASS_WITH_FOLLOWUPS or BLOCKED.
- `DESIGN_FIDELITY_GATE`: READY_FOR_REVIEW, CHANGES_REQUIRED or BLOCKED. The author may only
  declare READY_FOR_REVIEW; approval is the Product Owner's.
