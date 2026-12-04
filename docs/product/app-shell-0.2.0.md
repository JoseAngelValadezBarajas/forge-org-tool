# Adaptive app shell (Forge 0.2.0, FEAT-001 and FEAT-002)

Status: implemented on `feature/forge-0.2.0-product-evolution`; not a stable release.
Design intent: Figma `r10szKLgiIPVi2NBmbjTpm` (Windows `390:23`, Android Today `390:180`,
More `395:2048`). Values are inputs; the code is the contract. No pixel parity is claimed.

## FEAT-001: CoreFoundry 1.3.0

`@corefoundry-labs/forge-tokens`, `forge-icons` and `forge-ui` are pinned to `1.3.0` (exact) from
npm and resolved once (no duplicates). The shell uses `NavigationItemV2` (sidebar, bottom bar) and
`ListItemV2` (More). `CheckboxV2 shape="circle"`, `TextareaV2` and `FormFieldV2` are exported and
previewed in the Component Host ("CoreFoundry 1.3 adaptive components"). V1 components are not
migrated in bulk; only the shell moved.

## FEAT-002: layout follows space, not the operating system

| Space              | Navigation                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------- |
| Wider than 720 px  | Sidebar (244 px, collapsible to a 72 px icon rail), topbar with context and Ctrl+K       |
| 720 px or narrower | Bottom bar with `NavigationItemV2` vertical, workspace switcher and search in the header |

The bottom bar shows five destinations (Today, Inbox, Upcoming, Projects, More). It measures the
rendered longest word of each label in the item's own font (`useFiveDestinationsFit`), so system
text scaling, a narrow window and long labels all count. When five would be cramped it shows
four and moves Upcoming to More. Text scaling is never disabled or limited. The bar hides while the
on-screen keyboard covers the viewport and a field has focus, and it pads for
`safe-area-inset-*`. Android's back button is the browser history: every destination is a
route, nothing replaces history.

## Destination inventory

| Destination | Opens                      | Status                                                                                                                   |
| ----------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Today       | `/`                        | Functional                                                                                                               |
| Inbox       | `/?view=unorganized`       | **Temporary equivalent**: Today's Unorganized view (Inbox items without an Epic). It is not the full Inbox project list. |
| Upcoming    | `/?view=upcoming`          | **Temporary equivalent**: Today's Upcoming view (due in 14 days)                                                         |
| Projects    | `/overview`                | Functional. Planning, epics, work items and transfer stay reachable from here and by deep link                           |
| Review      | `/?view=verify`            | **Temporary equivalent**: Today's Verify view (work waiting verification)                                                |
| Insights    | none                       | **Pending.** Disabled in the sidebar (announced as unavailable) and a static row in More. No metrics, no link            |
| Settings    | `/workspaces/:id/settings` | Functional (workspace settings). Appearance lives in the topbar (desktop) and in More (phone)                            |
| More        | `/more`                    | Functional: Review, Insights (pending), Settings, Workspaces, Storage, Appearance; plus Upcoming when the bar shows four |
| Storage     | `/settings/storage`        | Functional; the sidebar footer shows the real provider and status                                                        |

Unchanged: workspace switching, project list and search, command palette (now also lists the
destinations above), due reminders, BYOC storage providers, Android cloud-only behaviour, import and
export routes, and every existing deep link.

## Differences from the design

- **No counts** next to Today and Inbox (Figma shows 4 and 2). The counts are not available
  to the shell without an extra query; none is invented.
- **Active item colour** is the CoreFoundry `primaryContainer` role, which is stronger than the
  Figma copper tint. No role was added and CoreFoundry was not modified.
- **Phone header** shows the mark, workspace switcher and search, not the wordmark or the avatar.
  The wordmark gives its room to the workspace name at larger text sizes; there is no user profile
  to show an avatar for.
- **No floating action button** on the phone Today: quick capture stays inline on the page.
- **No simulated window controls**: Tauri provides them. The desktop status bar of the mock is the
  sidebar footer's storage control (it also switches the provider).
- **Insights, Inbox and Review** are not separate pages yet (see the inventory).
- The sidebar has no "add project" button; projects are created from Projects.

## Validation

Each line says what ran and where. Browser runs are Chromium with emulated viewports; they are not a
device.

| Check                                                                                                                                                                                                  | Result                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `npm ci`-equivalent install, `typecheck`, web `build`                                                                                                                                                  | pass                                                                                                              |
| Web unit tests (vitest, jsdom)                                                                                                                                                                         | 383 pass, 8 skipped (skips pre-exist)                                                                             |
| Shell e2e (Playwright Chromium, isolated API and data): desktop destinations, Ctrl+K, collapse, disabled Insights, keyboard focus; phone destinations, deep links, More, back                          | pass                                                                                                              |
| Bottom bar at 320, 360, 375, 390 px with text x1, x1.5 and x2 (emulated by scaling computed font sizes): no horizontal overflow, targets at least 44 px, items inside the bar, no word broken mid-word | pass, one documented exception below                                                                              |
| Light, Dark, High contrast renders of the desktop sidebar and More                                                                                                                                     | rendered (evidence); no automated colour-contrast assertion of the new shell beyond the CoreFoundry certification |

**Known limit.** At 320 px with 2x text, "Projects" breaks mid-word even with four destinations. Nothing
overflows and targets stay 44 px. Text scaling is not limited.

**Native (Windows WebView2).** The debug Tauri host (`forge-org-desktop.exe`, WebView2 158, origin
`tauri.localhost`, isolated profile and data) was driven over the WebView2 debug port. 13 checks pass:
first-run Personal workspace and Inbox project, the six sidebar destinations in order, Today current,
Insights disabled and not a link, the real storage provider, Upcoming navigation, Ctrl+K, sidebar
collapse with accessible names kept, Tab order, the More route and no horizontal overflow. The window
cannot be narrower than 960 px (`minWidth`), so the bottom bar is not reachable there. Report and
screenshots: `docs/evidence/forge-0.2.0/native-webview2-*`.

**Not run.** Android: no device or emulator was available, so the bottom bar, safe areas, the on-screen
keyboard, the hardware back button, touch targets on a real screen and system font scaling are verified
only in Chromium with emulated viewports and emulated text scaling. Back is covered only as browser
history. The installed (NSIS) package, the signed build and Supabase against a real project were not
exercised. Android and Supabase checks belong to the Android integration pass. Evidence:
`docs/evidence/forge-0.2.0/`.

**Pre-existing, unchanged.** `npm run test:e2e:ux11-visual` (advisory in CI) fails two exact-geometry
checks (UX-03, UX-10) identically on `main` with CoreFoundry 1.1.0 and 1.3.0.
