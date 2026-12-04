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

| Screen                 | Node       | Viewport                                            | Implementation evidence                                                                 |
| ---------------------- | ---------- | --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Windows Today          | `390:23`   | 1120x716 content (760 less the 44 px native chrome) | `docs/evidence/design-driven-001/chromium-windows-today-1120x716*`, `native-webview2-*` |
| Android Today          | `390:180`  | 390x844                                             | `chromium-android-today-390x844*`                                                       |
| Android More           | `395:2048` | 390x844                                             | `chromium-android-more-390x844*`                                                        |
| Product Evolution page | `389:107`  | reference                                           | overview of the three frames above, read for intent                                     |

## How to run

```
FORGE_EVIDENCE_DIR=docs/evidence/design-driven-001 \
  node tooling/e2e/run-playwright-isolated.mjs e2e/fidelity --project=chromium-desktop
```

`apps/web/e2e/fidelity/design-fidelity.spec.ts` asserts the geometry and token checks and writes the
screenshots, side-by-side and overlay images. The Figma renders it compares against live in
`docs/evidence/design-fidelity-001/reference/` (exported from the frames above, unmodified). The
WebView2 run drives the debug Tauri host over the WebView2 debug port with an isolated profile and
data; it is a manual script, not part of CI.

## Geometry pinned by the test

CoreFoundry 1.3.0 exposes `--cf-v2-navigation-item-*` and `--cf-v2-list-item-*` geometry variables.
They are internal (not part of the documented contract), so the shell sets them in exactly three
places (`AppSidebar.module.css`, `BottomNavigation.module.css`, `MoreView.module.css`) and the test
fails if a CoreFoundry upgrade moves the result.

| Element                | Pinned value                                                          |
| ---------------------- | --------------------------------------------------------------------- |
| Sidebar                | 224 px (72 px collapsed)                                              |
| Sidebar item           | 37 px high, 6 px radius, active `#30261e`/`#d8874d`                   |
| Inactive sidebar label | `#f5f3ee` (the frame draws primary text, not muted)                   |
| Bottom bar item        | 56 px high, 70 px wide at 390 px; inactive `#9ea5ad`                  |
| Bottom bar active cell | `#30261e` tint, copper icon and label                                 |
| More row               | at most 66 px (Figma pitch 65 px)                                     |
| Header                 | workspace control and search present, no Appearance select            |
| Themes                 | effective CoreFoundry mode and computed colours, not only the capture |

Fixtures are deterministic and created through the real API: the tasks of the frames
(`Revisar integración de paquetes`, `Validar flujo Android`, `Actualizar documentación`,
`Revisar pull requests`) in the projects of the frames plus two Inbox tasks.

## Register of justified differences (DESIGN-DRIVEN-001)

Evidence is in `docs/evidence/design-driven-001/` (side-by-side and difference overlay per frame).

| Difference                                                                                               | Evidence                 | Why / proposal                                                                                          |
| -------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| No window title bar or controls; no phone status bar or home indicator                                   | frames show OS chrome    | Native areas, not drawn by the page. Compared with the chrome cropped.                                  |
| Spanish copy and date in the frames; English in the product                                              | `Jueves, 3 de diciembre` | The product is not localised yet; no string is translated ad hoc. Localisation is a separate feature.   |
| Header shows the real workspace name, not `Workspace`                                                    | topbar                   | It is the real context and the switcher. A literal `Workspace` would hide it.                           |
| Tasks with no date appear as a `NO DATE` section (and `NEXT 7 DAYS`, `OVERDUE`, `LATER` when they exist) | Today frames             | The frame shows two sections; omitting groups would hide real work. Rules in `todayModel.ts`.           |
| Sidebar projects are alphabetical and include Forge and Inbox                                            | sidebar                  | The frame lists three projects but a task belongs to `Forge`; the fixture creates it. Order is by name. |
| Phone header shows the workspace initial, not `JA`                                                       | header                   | There is no user profile; no fake user is shown. The circle switches workspace.                         |
| Inactive items in More: Insights is a static, unavailable row                                            | More                     | Insights has no page; it is announced as unavailable instead of linking nowhere.                        |
| More storage row: `Local DB` with a `Local` tag; frame is `Supabase · BYOC` with `Cloud`                 | More                     | The row shows the real provider; the frame's text is illustrative.                                      |
| Bottom bar drops to four, then three destinations with large text                                        | 320 px x2 capture        | Words are never broken and text scaling is not limited; hidden destinations live in More.               |
| `Views` menu and `...` row menu are text-based                                                           | Today                    | The frame has no equivalent for the relocated filters; they stay reachable.                             |
| FAB label contrast                                                                                       | FAB                      | Copper `#d8874d` with dark glyph meets 4.5:1 for the icon; no text on it.                               |
| High contrast: V1 tokens (sidebar, borders) keep the dark family                                         | HC capture               | Pre-existing architecture: high contrast is a V2 mode. CoreFoundry parts switch, V1 surfaces do not.    |
| Font rendering, icon antialiasing, subpixel colour fringes                                               | screenshots              | Chromium/WebView2 versus the Figma renderer.                                                            |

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
- Impact on other products: none of these are changed here; the proposals are additive.

Proposal for CoreFoundry (not done here, requires authorization): a documented `NavigationItemV2`
selected-state role (for example `navigationSelected`/`onNavigationSelected`) and documented
geometry tokens for density.

## Verdicts

A report states two separate verdicts:

- `FUNCTIONAL_GATE`: PASS, PASS_WITH_FOLLOWUPS or BLOCKED.
- `DESIGN_FIDELITY_GATE`: READY_FOR_REVIEW, CHANGES_REQUIRED or BLOCKED. The author may only
  declare READY_FOR_REVIEW; approval is the Product Owner's.
