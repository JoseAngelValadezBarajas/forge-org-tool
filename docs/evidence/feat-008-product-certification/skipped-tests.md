# Skipped-test register

Chromium full run before FEAT-008B: 34 skipped; after removing the two retired specs: 30 skipped. Web unit: 8 skipped before, 0 after.

| Category | Tests | Why |
| --- | --- | --- |
| Expected platform exclusion | about 31 of the 34 e2e skips | `test.skip` by project: desktop-only specs skip on `chromium-mobile` and phone-only specs skip on `chromium-desktop` (shell, fidelity, responsive, visual, collapsible sidebar, inbox touch, capture) |
| Project configuration | `PA-PLAN-LEGACY` (needs `FORGE_E2E_EPIC_LEGACY_FIXTURE=1` and the upgraded legacy SQLite fixture), `ux11-capture` (needs `FORGE_UX11_CAPTURE_DIR`) | Opt-in runs |
| Retired historical contract | `PA-PLAN-001 legacy work-item board contract`, `PA-PLAN-002 legacy dependency panel contract`; 8 unit tests in `PlanningPage.test.tsx` | Describe the removed manual board. AGENTS rule 15 says unmounted capabilities should not stay in the tree: follow-up to delete or re-point them |
| Blocked / pending coverage | none found | |

Coverage was not reduced; no skip was added in FEAT-008.

## Update after FEAT-008B

The retired-contract tests were reviewed one by one:

| Test | Decision | Reason and equivalent coverage |
| --- | --- | --- |
| Unit: filters the removed manual work-item board | Removed | The work-item board no longer exists (Epic board only) |
| Unit: persists a work item status dragged between columns | Removed | Work-item drag board removed. Epic drag is covered by "moves Epics between workflow columns"; status change by the Work Item page tests and e2e |
| Unit: creates a feature inside the selected epic | Removed | Replaced by the Epic page "New Work Item" dialog test |
| Unit: creates a Bug through the type buttons | Replaced | New `EpicDetailPage` test creates a Bug with its reproduction through the current dialog |
| Unit: both five-column Boards and legacy refining items | Removed | Legacy board removed |
| Unit: creates and removes a project dependency | Removed | No UI creates or removes dependencies any more (read-only display, covered in `FeatureDetailPage`) |
| Unit: marks a dependency clear when its blocker is done | Removed | Same |
| Unit: keeps the latest project response when navigation races | Revived | Still a real risk; rewritten against the Epic overview |
| e2e: PA-PLAN-001 legacy work-item board | Removed | Superseded by "PA-PLAN-001 current Epic Board" |
| e2e: PA-PLAN-002 legacy dependency panel | Removed | The Blocking/Blocked form no longer exists; "PA-PLAN-002 current" covers the relationships |

`PA-PLAN-LEGACY` (opt-in legacy-database fixture) was run for real: 1 passed. Web unit now: 490 passed, 0 skipped.
Coverage of current capabilities was not reduced.
