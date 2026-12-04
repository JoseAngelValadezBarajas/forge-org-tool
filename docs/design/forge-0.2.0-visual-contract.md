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

## Dimensions and colours (from the node properties, DESIGN-DRIVEN-002)

Read from `get_design_context` of `390:23`, `390:180` and `395:2048`, not from screenshots. The
effective page is the frame less native chrome: Windows 1120x715 (760 less the 44 px window bar and
its 1 px divider), phone 390x794 (844 less the 32 px status area and 18 px gesture area).

| Element       | Windows                                                                                                                                           | Android                                                                                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sidebar       | 224 px, padding 22/14/20, 7 px rhythm, 196 px items, then a 1 px separator                                                                        | not shown                                                                                                                                                                                   |
| Nav item      | 37 px, radius 6, pl 10 / pr 8, gap 8, icon **16**, label 13/500, count 11/400                                                                     | -                                                                                                                                                                                           |
| Section label | WORKSPACE / PROJECTS 10/600, no tracking, x = 14                                                                                                  | -                                                                                                                                                                                           |
| Project item  | 32 px, pl 10, gap 10, folder **14**, name 12/500; `+` **14**                                                                                      | -                                                                                                                                                                                           |
| Identity      | mark 32 (radius 8, `F` 18/700), `FORGE` 14/700, gap 10                                                                                            | same, in a 58 px header (px 24) + 1 px divider                                                                                                                                              |
| Header        | top tools 32 px, y 20, px 48: context 12/400, search **17**, `Ctrl K` 11/400                                                                      | account circle 30 (11/600) at x 336                                                                                                                                                         |
| Content       | px 48, pt 20, rhythm 18                                                                                                                           | px 24, pt 22 (More: 20), rhythm 16 (More: 12)                                                                                                                                               |
| Title / date  | 30/600 + 13/400, gap 6                                                                                                                            | 28/600 + 12/400, gap 6                                                                                                                                                                      |
| Capture       | 46 px, radius 12, px 15, gap 10, `+` **18**, text 14/400, `↵` 16                                                                                  | 48 px                                                                                                                                                                                       |
| Section       | heading 24 px (11/600, count 11/400), 2 px gaps, divider with 18 px each side                                                                     | 16 px each side                                                                                                                                                                             |
| Task row      | 60 px, pl 2 / pr 6, gap 14, circle **20** (1.3 px muted stroke), title 14/500, project 11/400, `···` 19/500                                       | 62 px, 44 px completion target (circle at x 36), gap 12, title at x 80, `···` 18/500                                                                                                        |
| Progress      | 22 px, icon **14**, gap 16, text 12/400                                                                                                           | 20 px, text 11/400                                                                                                                                                                          |
| Status bar    | 1 px divider + 30 px, dot 7, 11/400, px 18                                                                                                        | not shown                                                                                                                                                                                   |
| Bottom bar    | -                                                                                                                                                 | 1 px divider + 70 px, px 20, five 70x56 cells (radius 10), icon **20**, gap 6, label 10/500                                                                                                 |
| FAB           | -                                                                                                                                                 | 48 px, radius 12, copper, plus **22**, 14 px above the bar, 24 px from the edge                                                                                                             |
| More          | -                                                                                                                                                 | rows 53 px (title 13/500, detail 11/400, gap 4, chevron 16), 12 px rhythm, label 24 px, one separator, provider row 40 px (folder 18, 13/500), tag 24 px (radius 5, 11/500), caption 13/400 |
| Colours       | `#111315` page, `#121416` sidebar/bars, `#30363d` borders, `#f5f3ee` text, `#9ea5ad` muted, `#d8874d` accent, `#30261e` selected, `#24292e` hover | same                                                                                                                                                                                        |
| Font          | Inter 400/500/600/700, line-height normal, no letter-spacing                                                                                      | same                                                                                                                                                                                        |

Icon geometry is the one drawn in the frames (24 unit grid, 1.75 round strokes, 2 for Search). The
frames place those 24 px vectors inside smaller frames (14 to 22 px) without scaling, so Figma's own
render draws them larger and offset; the contract uses the frame sizes above (the component
intent). See the register in the gate document.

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

`apps/web/src/design/figmaIcons.tsx` holds the exact SVG geometry exported from the frames (Clock,
Folder, History, Layers, CheckCircle, Info, Settings, Search, Menu, ChevronRight, Plus).
`@corefoundry-labs/forge-icons` 1.3.0 draws different shapes for the same names (rounded Folder,
different Clock and Settings, 1.8 stroke), so it cannot reproduce the frames. Proposal for
CoreFoundry (not done): publish this geometry. The sidebar toggle keeps a package icon because the
frames have none.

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

## FEAT-003B / FEAT-004 screens

The Product Owner approved Inbox, New task and Upcoming from the certification through
`b9158f8`, along with the App Shell, Today and More. The approval applies to FEAT-003B and FEAT-004.

Figma nodes: Inbox `394:121` (Windows) / `394:262` (Android); New task `394:349` / `394:494`;
Upcoming `394:586` / `394:848`. Routes: `/inbox`, `/inbox/new`, `/upcoming`; `/?view=unorganized` and
`/?view=upcoming` redirect (replace) to them.

**Inbox membership.** There is no Inbox entity. An item is in the Inbox when it is an open feature of
the workspace's project named "Inbox" (fallback: first project) with no Epic. It leaves when it is
completed, gets an Epic, or is moved to another project. **Checkbox semantics:** the circle
completes (with Undo); selection for organizing is the row-menu item "Select to organize", never the
circle. The action reads "Organize selection" or explicitly "Organize all tasks". Opening the
dialog fixes its target IDs to the current selection or the current pending list. New items are
excluded, and tasks that leave the Inbox are removed from the dialog. Bulk organizing reports
each outcome. Retrying from the same dialog covers only failed tasks still in the Inbox.

**Capture.** One flow (`createTask`, `useQuickCapture`) serves Today, Inbox and New task: title only,
Enter or the integrated action, natural dates ES/EN, duplicate-submit guard, text kept on error. No
project means the Inbox. New task is reached from the command palette ("New task") and from the
Inbox capture (`+` opens the form by touch or click and Shift+Enter does the same by keyboard).

**Upcoming.** A month grid (Monday first, local `YYYY-MM-DD` dates, no UTC conversion) over every
dated open task of the workspace; the agenda lists the next 14 days, or the chosen day's tasks. Keyboard:
arrows ±1/±7 days, Home/End, Page Up/Down ±1 month (Shift ±1 year). No reminders or events are invented.

**Registered deviations.** Figma copy is Spanish, the UI keeps the approved English copy (calendar
month and weekday labels follow the browser locale); the Android Inbox/Upcoming/New task frames omit the
header search icon, the approved header is kept; calendar cells show the task title truncated (Figma
shows short event names). "Today" is marked by `aria-current`. At 390 px, Android reference layouts
keep the 48 × 32 px days. Month arrows have separate 44 × 44 px mobile targets around the original
24 px icons. New task composes the 13 px Figma chevron with `SelectV2` through its public `className`.

## FEAT-005 Projects and Planning

Windows Projects and Project Overview use horizontal insets of 48 px. Board uses 24 px.
Android uses 24 px for all three screens. The Windows target has a 225 px sidebar.
The six original exports and node properties are in the
[FEAT-005 evidence directory](../evidence/feat-005-projects-planning/README.md).
The Product Owner approved FEAT-005 visually (recorded in the
[fidelity gate](../quality/design-fidelity-gate.md)).

## FEAT-006 Work item and Review

Windows content is 799 px wide (48 px insets, 224 px sidebar); Android is 342 px (24 px insets).
Pages sit 2 px above the shell's default content origin (`margin-top: -2px`, as Inbox and Upcoming
do); the Work item uses the shell's projects header instead, which already has that offset.

- **Work item** (`395:916`, `395:1096`): heading 30/600 (28 on a phone), 13 px subtitle, identity row
  28 px (key and status tags 24 px, edit icon 16 px with a 44 px target), title 23/600 (19 on a
  phone), description 13, four properties 190/190/190/199 with a 10 px gap and 36 px boxes (2 × 2 on
  a phone), criteria rows 36 px 15 px apart, attachments row, primary action 36 px (44 on a phone).
  Status and Priority are editable and persist; Project and Type are immutable and shown as values
  without a chevron. The primary action follows the status: Backlog/Ready → Iniciar trabajo,
  In Progress → Enviar a Verify, Verify → Marcar como Done and Devolver a In Progress, Done → none.
  Everything the page managed before (criteria edit/reorder/delete, tasks, dependencies, Bug
  reproduction and screenshots, notes, tags, archived restrictions, navigation, import/export)
  stays, in "Más detalles" (open by default for Bugs) and in the criterion `⋯` menu.
  The criterion mark follows Figma 395:913: an empty circle when pending and a bare check when
  satisfied, 18 × 20, muted text colour, no fill; it is `AcceptanceCriterionControl`, a native
  checkbox with a 44 px target. "+ Añadir criterio" sits in the criteria header row, so the list keeps the frame's spacing.
- **Review** (`395:1234`, `395:1379`): standalone page at `/review`; `/?view=verify` redirects to it.
  Pending = the work items in Verify (the shell counter and the Verify view use the same rule).
  The second tab is "Completados" (status Done), never "Verificados". Cards 126 px (padding 12,
  radius 8). A phone shows the two tags only (no filter button, no section heading), as the frame.
  Pending is ordered by most recent update.

Original exports and measurements: [FEAT-006 evidence directory](../evidence/feat-006-work-items-review/README.md).

## FEAT-007 Insights and Settings

- **Insights** (`395:1469`, `395:1649`): four 192 × 82 statistics (two 166 × 82 on a phone), a
  bar area of 138 px (bars 54 px wide, radius 3, up to 126 px; 28 px bars and 104 px on a phone),
  and the Atención list. The bars are an ordered list with a visually hidden text per interval, with
  no chart library. Definitions and limits of every metric are in the
  [FEAT-007 evidence directory](../evidence/feat-007-insights-settings/README.md).
- **Settings** (`395:1775`, `395:1938`): rows of 53 px (title 13/500, value 11) in two groups.
  Apariencia opens the theme dialog, Recordatorios the reminder preferences, Almacenamiento the
  storage page, Importar y exportar the transfer page and Acerca de Forge shows the real version.
  Densidad shows `Comfortable` as a fixed value (no density preference exists) and is not a control.
