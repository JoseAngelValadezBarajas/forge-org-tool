# Skipped-test register

Chromium full run: 34 skipped. Web unit: 8 skipped.

| Category | Tests | Why |
| --- | --- | --- |
| Expected platform exclusion | about 31 of the 34 e2e skips | `test.skip` by project: desktop-only specs skip on `chromium-mobile` and phone-only specs skip on `chromium-desktop` (shell, fidelity, responsive, visual, collapsible sidebar, inbox touch, capture) |
| Project configuration | `PA-PLAN-LEGACY` (needs `FORGE_E2E_EPIC_LEGACY_FIXTURE=1` and the upgraded legacy SQLite fixture), `ux11-capture` (needs `FORGE_UX11_CAPTURE_DIR`) | Opt-in runs |
| Retired historical contract | `PA-PLAN-001 legacy work-item board contract`, `PA-PLAN-002 legacy dependency panel contract`; 8 unit tests in `PlanningPage.test.tsx` | Describe the removed manual board. AGENTS rule 15 says unmounted capabilities should not stay in the tree: follow-up to delete or re-point them |
| Blocked / pending coverage | none found | |

Coverage was not reduced; no skip was added in FEAT-008.
