# FEAT-008 Product Consolidation and Multiplatform Certification

Scope of Forge 0.2.0 is frozen (FEAT-001..007 approved). **Global status: PASS_WITH_FOLLOWUPS.** The candidate is
compilable and passes the automated gates on Linux, on a clean Windows runner and in Chromium, but it is **not
distribution-ready**: Android native, installer-over-installer upgrade and live Supabase certification are still
pending (see `platform-matrix.md`). Nothing was merged, tagged or released.

Files: `platform-matrix.md` (gates), `skipped-tests.md`, `risk-inventory.md`, `upgrade-report.md`,
`security-report.md`, `android-report.md`, `manual-install-procedure.md`, `release-checklist.md`, `performance.json`.
Related: `docs/operations/desktop-test-isolation.md` (R1) and `docs/operations/byoc-certification-procedure.md`.

## FEAT-008B changes
- **R1 resolved**: an explicit isolated profile (`FORGE_ISOLATED_PROFILE_DIR`) for the desktop host, fail-safe, with a
  smoke preflight. Production paths and preferences are unchanged. See the operations note for cause, fix and tests.
- **Version 0.2.0** prepared with the repository's own contract (`tooling/release/release-version.mjs`), no tag.
- **Dependencies**: `react-router-dom` 7.18.7; `opentelemetry-api` pinned to 1.45.2 (1.46.0 breaks FastAPI's telemetry).
- **Retired tests** reviewed one by one (see `skipped-tests.md`); web unit is 490 passed, 0 skipped.
- **Test defects found by CI and fixed** (no tolerance or assertion weakened): PA-PLAN-001 asserted a heading of the page
  being left; a New task unit test raced the focus effect; the installed-app smoke had stale locators from FEAT-005.
- English base language and the mobile Settings Back action (from FEAT-008).

## Versions (all 0.2.0)
`package.json`, `package-lock.json`, `apps/web`, `packages/api-client`, API (`pyproject.toml`, FastAPI app, `uv.lock`),
OpenAPI contract, Tauri `tauri.conf.json` (drives the NSIS name and the Android versionName), Rust crates
`forge-org-desktop` and `forge-org-desktop-policy` with their lockfiles, About (read from the web package at build time).
Verified by `release-version.test.mjs` and by the artifacts below. `applicationId` / identifier `com.forge.orgtool` and
all signing configuration are unchanged. CoreFoundry stays at 1.3.0 (not touched).

## Final validation
| Check | Result |
| --- | --- |
| typecheck, ESLint, Prettier (`format:check`), build | pass |
| check:architecture, check:design-system, check:tokens, test:architecture (tooling contracts) | pass |
| Web unit (Vitest, from `apps/web`) | 490 passed, 0 skipped |
| API (pytest) | 149 passed |
| Rust: policy crate / host | 15 / 4 passed; clippy (`lint:rust`) clean |
| `npm audit --omit=dev`, `pip-audit` | 0 vulnerabilities in production dependencies; pip-audit clean |
| Full Chromium suite (desktop + mobile, local, final code) | see "Chromium" below |
| CI Quality (api, web with `test:e2e:full`, desktop installed-app smoke) | all success |
| CI Android Debug APK | success |

Operational note: run Vitest from `apps/web` (as the package script does). Running it with `--root apps/web` from
the repository root can change the drive-letter case (`c:/` vs `C:/`) on Windows and break `vi.mock`.

## Chromium (local, final code)
Full run on this workstation (desktop and mobile projects, visual and fidelity included): **90 passed, 30 skipped,
2 failed** (9.7 min). The two failures were `PA-ORG-001` (the Create project dialog stayed visible past the 5 s
expectation) and `PA-TRN-001` (the "Import complete" heading did not appear in time). Run alone, each passed 3 of 3
times, and the full CI suite (`test:e2e:full`, Linux) passed on the same code, so they look load-dependent on a
workstation that was also running a browser and CI polling. They are not reproducible on demand, so nothing was changed:
no timeout, tolerance or assertion was touched. `PA-ORG-001` also failed once in an earlier batch, so it stays on the
watch list (R8). The 30 skipped are expected project exclusions and opt-in fixtures (`skipped-tests.md`).

## Candidate artifacts (CI, commit `6e0b9d6`; CI builds the PR merge commit `fb3c4a6`)
| Artifact | Where | sha256 |
| --- | --- | --- |
| NSIS installer `FORGE Org Tool_0.2.0_x64-setup.exe` (21,977,046 bytes) | artifact `forge-org-desktop-fb3c4a6eb92114dc30fad3fa305ac0d1968c1a20-windows-x64` of https://github.com/JoseAngelValadezBarajas/forge-org-tool/actions/runs/47415656811 | `6bea1727a014f9ec226cd0fe81be48e699eb7806a1c4b32f17c6e71642427ece` |
| Android debug APK `app-universal-debug.apk` (135,160,007 bytes) | artifact `forge-android-debug-fb3c4a6eb92114dc30fad3fa305ac0d1968c1a20` of https://github.com/JoseAngelValadezBarajas/forge-org-tool/actions/runs/47415656958 | `418716e93acd0678e59f3332b8e69d2517ba578a789e59706a02440290f382e3` |

Both are unsigned-for-release candidates (the installer has no release signing here; the APK is debug-signed). CI
artifacts expire; rebuild from the commit if needed. A locally built installer from an earlier commit is not the candidate.

## Windows on a clean CI runner (real WebView2)
The installed-app smoke ran on a fresh GitHub Windows runner against the installer above and passed: silent install,
isolation preflight (reported paths all inside the run's directory, Local DB provider, refusal of a profile pointing at
the real data), start, single-instance activation, sidecar ownership, SQLite records, task capture, project, epic, Bug
with a real file-picker screenshot, graceful close, reopen with persistence, then **uninstall that removed the app and
kept the database and attachments**. Window 1044x788. Not covered in native: Ctrl+K, themes, display scaling,
reminders, import/export, error and recovery paths (these are covered in Chromium only).

## Performance (see `performance.json`)
Headless Chromium, 1120x760, 5 projects / 200 work items, one run each: Today 748 ms, Projects 346, Board 351, Review 550,
Insights 537, Settings 302; in-app navigation 163-190 ms; JS heap 65 MB. No budgets exist and no problem was shown, so no
code changed. Native startup and memory were not measured.

## Manual Product Owner actions
1. Android: install the debug APK on a clean device/emulator and run the checklist in `android-report.md`.
2. Windows: run the installer on a clean profile or VM (`manual-install-procedure.md`) for the parts CI does not cover,
   and, if a 0.1.3 installer is available, the installer-over-installer upgrade.
3. BYOC: create a disposable Supabase project and follow `docs/operations/byoc-certification-procedure.md`.
4. Check the real Supabase workspace once, as reported earlier: a pre-fix local run loaded the real provider for a few minutes.
5. Decide the release signing and notes steps (not done here) and the follow-ups in `risk-inventory.md`.
