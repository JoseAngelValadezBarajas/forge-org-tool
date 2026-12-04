# FEAT-007 Insights and Settings

| View | Figma original | Chromium side by side | 50% overlay | Difference | Measurements |
| --- | --- | --- | --- | --- | --- |
| Insights, Windows | [395:1469](reference/insights-windows.png) | [Comparison](certification/chromium-insights-windows-dark--side-by-side.png) | [Overlay](certification/chromium-insights-windows-dark--overlay-50.png) | [Diff](certification/chromium-insights-windows-dark--difference.png) | [Table](certification/measurements-insights-windows.md) |
| Insights, Android viewport | [395:1649](reference/insights-android.png) | [Comparison](certification/chromium-insights-android-dark--side-by-side.png) | [Overlay](certification/chromium-insights-android-dark--overlay-50.png) | [Diff](certification/chromium-insights-android-dark--difference.png) | [Table](certification/measurements-insights-android.md) |
| Settings, Windows | [395:1775](reference/settings-windows.png) | [Comparison](certification/chromium-settings-windows-dark--side-by-side.png) | [Overlay](certification/chromium-settings-windows-dark--overlay-50.png) | [Diff](certification/chromium-settings-windows-dark--difference.png) | [Table](certification/measurements-settings-windows.md) |
| Settings, Android viewport | [395:1938](reference/settings-android.png) | [Comparison](certification/chromium-settings-android-dark--side-by-side.png) | [Overlay](certification/chromium-settings-android-dark--overlay-50.png) | [Diff](certification/chromium-settings-android-dark--difference.png) | [Table](certification/measurements-settings-android.md) |

Originals are 1× Figma MCP exports. The fixture is created through the real API: 24 Done items, 3 blocked items (each with a real dependency on an In Progress item), 7 in progress (three blockers plus four), and 2 in Verify. All geometry rows are within ±1 CSS px ([Windows Insights](certification/measurements-insights-windows.md), [Android Insights](certification/measurements-insights-android.md), [Windows Settings](certification/measurements-settings-windows.md), [Android Settings](certification/measurements-settings-android.md)).

## Insights metrics: definitions and provenance

The page derives every number from the workspace data already loaded for Today (items and dependencies): no extra requests and no N+1 reads. It reads the workspace again when it is entered.

| Metric | Definition | Kind |
| --- | --- | --- |
| Bloqueadas | Open items with an unfinished blocking dependency. Same rule as the Blocked view. | Current state |
| En progreso | Open items in status In Progress. | Current state |
| En Verify | Items in status Verify. Same rule as Review and the shell counter. | Current state |
| Completadas | Items in status Done whose **last update** falls in the period (local date). | **Approximation** |

Forge stores no completion date and no status history, so "completed in the period" cannot be exact: an item edited after completion moves to the date of the edit, and a Done item last updated outside the period is not counted. The page says so under the chart. Unreadable dates are excluded from the chart and not guessed.

- **Esta semana** = the calendar week Monday to Sunday that contains today (local time); future days are 0. **30 días** = today and the previous 29 days, in six 5-day intervals.
- The bars are an ordered list; every interval has a visually hidden text ("Jueves: 3 completadas") and the total is repeated as text. Bars use a CSS variable, no chart library. The current interval is highlighted. The fixture creates its items at the time of the run, so all completions fall on today; the bar distribution in the frame is not reproducible without back-dating updates, which the API does not allow. Heights and the highlight rule are covered by unit tests (`insightsModel.test.ts`).
- **Atención** links to Blocked (`/?view=blocked`) and to Review. Counts come from the same rules as those views.
- The scope label shows the real workspace name where the frame says "Workspace personal".

## Settings

| Row | Value shown | Opens |
| --- | --- | --- |
| Apariencia | Real theme preference + "Acento Forge" | The theme dialog (dark, light, high contrast, system; persisted) |
| Densidad | "Comfortable · fija en esta versión" | Nothing: no density preference exists, so it is a disabled row, not a control |
| Recordatorios | Real state of the device reminder preference | The reminder preferences (when the platform supports them) |
| Almacenamiento | Real provider (`SQLite local` or Supabase BYOC) | The storage page |
| Importar y exportar | "Exporta e importa los datos del workspace" | The transfer page of the active workspace |
| Acerca de Forge | `Versión` plus the real application version (from the build) | The about dialog |

Changing the storage provider never syncs data automatically (the page says so). No credentials appear in the evidence; no Supabase access was made. The version comes from `apps/web/package.json` at build time (`__FORGE_VERSION__`). Where the frame places workspace administration (rename, archive) is not drawn; it stays at `/workspaces/manage` from the workspace switcher.

## Justified differences from the frames

| Difference | Why |
| --- | --- |
| Insights bars show today's activity only | See above: fixtures cannot back-date `updated_at`. |
| "Completadas" label and an explanatory note | Frame says nothing about provenance; honesty rule. |
| StatisticV2 puts the label under the value in the CoreFoundry order | The component owns the order; geometry matches. |
| Settings chevron is the 16 px frame icon in the end slot; the phone header shows the brand and search instead of a back arrow | Shell-level header; search is required on phones. |
| Density value and the storage value are real | See the table. |
| Spanish copy in the frames, English in the product | Proposed for FEAT-008 (no localisation exists). |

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

## CoreFoundry limitations inventory (FEAT-001 to FEAT-007)

CoreFoundry stays at exactly 1.3.0; nothing was modified or published. Each item is a proposal, not done here.

| Limitation | Where it showed | Local workaround | Proposal |
| --- | --- | --- | --- |
| `NavigationItemV2` active state uses `primaryContainer` (saturated brown in dark) | App shell | Nested `ThemeScope` with a derived theme | A documented navigation-selected role |
| `validateTheme` rejects `#9ea5ad` as `onSurfaceVariant` | App shell | `--forge-text-muted` | Relax the check or document the pair |
| `TextInputV2` has no adornment slots | Capture field | Native input in the form | `startAdornment` / `endAdornment` |
| `CheckboxV2` paints a filled box and has no glyph appearance (empty circle / bare check, no container) | Today, Work item criteria | Forge `AcceptanceCriterionControl` composes a native checkbox with a drawn mark (Work item criteria only) | A documented `appearance` (`outline` / `glyph`) and a documented touch-target offset |
| `ListItemV2` fixes `line-height` and draws its own chevron | More, Settings | `chevron={false}` and the end slot | Documented chevron slot and line-height token |
| `StatisticV2` fixes the label order and has no size tokens beyond `--cf-v2-statistic-*` | Insights | Local variables | Documented layout tokens |
| No compact select / chip-toggle sizing | Filters, Work item properties, period chips | Local CSS over the public `className` | A compact density for `SelectV2` and a chip toggle group |
| No inline-percentage progress layout | Projects | Local variables | Documented progress variants |
| `forge-icons` 1.3.0 geometry differs from the frames | Everywhere | Local `FigmaIcon` set from the Figma assets (adds Edit and Link) | Publish the frame geometry |

## Open points for FEAT-008 (not started)

Spanish/English consistency of labels; a density preference; a completion date to make "Completadas" exact; Story attachments; the phone project filter in Review; a phone back link in Settings.

## Reproduce

Same commands as [FEAT-006](../feat-006-work-items-review/README.md#reproduce) with `docs/evidence/feat-007-insights-settings/certification`. [Theme and contrast report](certification/themes-feat-006-007.json) · [Native Windows report](certification/native-webview2-report.json)

The Product Owner's visual approval of FEAT-007 is pending.
