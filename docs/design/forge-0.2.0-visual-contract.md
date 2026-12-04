# Forge 0.2.0 visual contract (DESIGN-DRIVEN-001)

Source of truth: Figma `r10szKLgiIPVi2NBmbjTpm`, page Product Evolution (`389:107`): Windows Today
`390:23`, Android Today `390:180`, Android More `395:2048`. Figma was inspected through the MCP
server and never modified. The unmodified renders used for comparison are stored in
`docs/evidence/design-fidelity-001/reference/`. This contract is what the presentation is built
from; the way fidelity is judged is [`docs/quality/design-fidelity-gate.md`](../quality/design-fidelity-gate.md).

The presentation is built from the design and wired to the existing capabilities. It is not the
previous UI recoloured. Components come from the published CoreFoundry 1.3.0 packages
(`NavigationItemV2`, `ListItemV2`, `CheckboxV2`, `ButtonV2`, `DropdownMenuV2`, `TextInputV2`,
`FormFieldV2`, `TextareaV2`); none is copied.

## Dimensions and colours

| Element         | Windows (1120 wide)                                          | Android (390 wide)                              |
| --------------- | ------------------------------------------------------------ | ----------------------------------------------- |
| Sidebar         | 224 px (72 px collapsed), `#121416`, 1 px `#30363d` edge     | not shown                                       |
| Sidebar item    | 37 px high, 6 px radius, icon 18 px                          | -                                               |
| Active item     | `#30261e` tint, label and icon `#d8874d`                     | same tint on the bottom cell                    |
| Header          | context line (32 px high, 20 px top, 48 px side)             | 58 px: FORGE mark + circular workspace + search |
| Content column  | 48 px side padding, 18 px top                                | `calc(100% - 48px)`, 22 px top, 96 px bottom    |
| Title           | 30 px / 600 and a 13 px secondary date                       | 28 px / 600, 12 px date                         |
| Capture         | 46 px field, 8 px radius, `+`, placeholder, `↵`              | 48 px                                           |
| Task row        | 60 px, 20 px circle, 14 px title, 11 px project              | 62 px                                           |
| Status bar      | 31 px, storage status left, `Forge` right                    | not shown                                       |
| Bottom bar      | -                                                            | 56 px cells, 70 px wide, radius 10, icon 20     |
| Floating action | -                                                            | 48 px, radius 12, copper, above the bar         |
| Page background | `#111315`; text `#f5f3ee`; muted `#9ea5ad`; accent `#d8874d` |                                                 |

## Hierarchy

Windows: native window chrome (not drawn by the page) > sidebar (FORGE, WORKSPACE group, PROJECTS
group, Settings) > header context + search > title and date > capture > sections > progress line >
status bar. Android: header > title and date > capture > sections > progress > FAB > bottom bar.
More: title, description, WORKSPACE rows (Review, Insights, Settings), separator, STORAGE row.

## Node to component map

| Figma node     | Element                                | React                                                                       |
| -------------- | -------------------------------------- | --------------------------------------------------------------------------- |
| `390:23`       | Windows Today frame                    | `app/App.tsx` composing `AppSidebar`, topbar, `TodayPage`, `StatusBar`      |
| sidebar        | FORGE identity, rule, groups, Settings | `app/shell/components/AppSidebar` over `NavigationItemV2`                   |
| `390:116`      | `Workspace / Today` context            | `App.tsx` topbar + `WorkspaceSwitcher inline` (a real menu: switch, manage) |
| `390:117`      | search icon + `Ctrl K`                 | `App.tsx` search button opening the `CommandPalette`                        |
| title, date    | Today heading                          | `features/today/TodayPage.tsx` header                                       |
| capture        | `+` placeholder `↵`                    | `TodayPage` capture form (single capture flow, also used by the FAB)        |
| section + rows | EN PROGRESO / PARA HOY                 | `TodayPage` sections, `CheckboxV2 shape="circle"`, `DropdownMenuV2` per row |
| progress       | `0 de 4 tareas completadas`            | `TodayPage` `daily-progress`                                                |
| status bar     | `Local workspace` / `Forge`            | `app/shell/components/StatusBar` (real provider, switches provider)         |
| `390:180`      | Android Today frame                    | `App.tsx` mobile header, `TodayPage`, `BottomNavigation`, FAB               |
| `395:2048`     | Android More frame                     | `app/shell/components/MoreView` over `ListItemV2`                           |

## Icons

Lucide icons from `@corefoundry-labs/forge-icons`. Sidebar 18 px, bottom bar 20 px (rendered 22),
search 17 px, `+` 16 px, folder icon for every project, clock/inbox/history/layers/check/info per
destination.

## Removed, moved or replaced

| Before                                                           | Now                                                                                                      |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Permanent Workspace dropdown under the wordmark                  | Header context (`Workspace / Today`) with the same menu; persistence unchanged                           |
| `Search · Ctrl K` button, Appearance select in the topbar        | search icon + `Ctrl K`; theme moved to Settings                                                          |
| Storage footer, project search, collapse-projects in the sidebar | status bar (storage), `+` creates a project; list always shown                                           |
| Six-filter bar on Today                                          | `Views` menu (Today, Upcoming, Blocked, Review, Stalled, Inbox) with counts                              |
| `Add` button, date input, per-row buttons                        | `↵` submit (accessible name `Add task`), row `...` menu (Organize, Due today, Choose a date, Clear date) |
| Permanent reminders switch                                       | Settings > Reminders                                                                                     |
| Workspaces, Theme rows in More                                   | Settings (theme, reminders, workspace) and the header (workspaces)                                       |

## Capabilities preserved (with the test that proves each)

| Capability                                 | Where it is proved                                                          |
| ------------------------------------------ | --------------------------------------------------------------------------- |
| Real capture, complete, Undo               | `features/today/TodayPage.test.tsx`, `e2e/today/today-workflow.spec.ts`     |
| Dates (today, chosen, cleared)             | `TodayPage.test.tsx` (row menu, date dialog)                                |
| Organize                                   | `TodayPage.test.tsx`, `e2e/today/organize-and-views.spec.ts` (PA-TODAY-003) |
| Blocked / Review / Stalled / Inbox         | `viewsModel.test.ts`, PA-TODAY-004                                          |
| Reminders                                  | `ReminderSettings` in Settings; `dueReminders` tests                        |
| Workspace switch and persistence           | `app/App.test.tsx` (switch, discard stale response, manage)                 |
| Projects, create project                   | `App.test.tsx` (sidebar `+`, palette `Project: X`), PA-ORG-001              |
| Storage providers (Local, Supabase)        | `App.test.tsx` storage menu tests (status bar), Storage Settings route      |
| Command Palette                            | `App.test.tsx`, PA-A11Y-01                                                  |
| Theme (Dark, Light, System, High contrast) | `App.test.tsx` (Settings), FID-A11Y (effective theme and computed colours)  |
| Deep routes, import/export, error states   | unchanged route table in `App.tsx`; transfer and planning suites            |
