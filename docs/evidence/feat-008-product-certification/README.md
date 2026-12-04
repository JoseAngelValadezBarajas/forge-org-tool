# FEAT-008 Product Consolidation and Multiplatform Certification

Scope of Forge 0.2.0 is frozen (FEAT-001..007 approved). Global status: **PASS_WITH_FOLLOWUPS for the engineering candidate; NOT a distribution-ready release candidate** (native runtime, Android and live Supabase certification are pending). Nothing was merged, tagged or released.

Files: `platform-matrix.md`, `skipped-tests.md`, `risk-inventory.md`, `upgrade-report.md`, `security-report.md`, `manual-install-procedure.md`, `release-checklist.md`, `performance.json`.

## What changed in FEAT-008
- English is the product base language (commit `d89b7a0`); user content, importer synonyms, quick-capture parsing and locale date formats are unchanged. ES/EN support stays a later proposal.
- Mobile Settings header shows the Back action of Figma 395:1938 (returns to More).
- Prettier fixes (`2f875fc`). New measurement-only spec `e2e/performance/measure.spec.ts` (no budgets).
- No baseline images were regenerated: the fidelity specs compare geometry and tokens, and only their text locators changed with the English strings. Known visual difference: the Figma frames carry Spanish sample copy, the product is English.

## Final validation (this commit)
| Check | Result |
| --- | --- |
| typecheck, ESLint, Prettier, build | pass |
| check:architecture, check:design-system, check:tokens | pass |
| test:architecture (tooling contracts) | pass |
| Web unit (Vitest) | 488 passed, 8 skipped |
| API (pytest) | 149 passed |
| Rust: desktop crate / src-tauri | 8 / 4 passed; clippy (`lint:rust`) clean |
| Ruff (`lint:python`) | pass |
| Full Chromium suite (desktop + mobile projects) | 92 passed, 34 skipped, 0 failed (7.8 min) |
| Flakes | 2 one-off failures under batch load (PA-ORG-001, FEAT-003B/004 stress); both passed alone, PA-ORG-001 5/5. Not reproducible; no assertion or tolerance changed |

## Performance (measurement, see `performance.json`)
Headless Chromium, 1120x760, 5 projects / 200 work items, one run each: Today 748 ms, Projects 346, Board 351, Review 550, Insights 537, Settings 302; in-app navigation 163-190 ms; JS heap 65 MB. No budgets exist, no problem demonstrated, no code changed. Startup, memory of the native host and artifact sizes beyond the 20 MiB installer were not measured.

## Candidate artifacts
NSIS: `apps/desktop/src-tauri/target/release/bundle/nsis/FORGE Org Tool_0.1.3_x64-setup.exe`, 20 MiB, sha256 `ca942d5e20874c0919e1f984ec1d5cfac175a5102f0996511409c18c8aa73713` (local, git-ignored, label still 0.1.3). APK: none.

## Manual Product Owner actions
1. Check the real Supabase workspace: an isolated local smoke run loaded the real saved provider for a few minutes (no deliberate writes).
2. Run the installer on a clean Windows profile or VM, and the Android debug APK from CI on a device (see `manual-install-procedure.md`).
3. Provide a throwaway Supabase project to certify BYOC live.
4. Decide the 0.2.0 version bump and the follow-ups in `risk-inventory.md`.
