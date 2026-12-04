# FEAT-008 Product Consolidation and Multiplatform Certification (in progress)

Status: **handoff, not a release-candidate verdict.** Scope of Forge 0.2.0 is frozen (FEAT-001..007 approved).

## Done and verified

| Item | Evidence |
| --- | --- |
| Prettier clean on the four flagged files | commit `2f875fc`; `npm run format:check:web` passes |
| English as the base product language (8B) | commit `d89b7a0`; unit suite 488 passed / 8 skipped, ESLint, tsc and Prettier clean |
| Mobile Settings header shows Back (Figma 395:1938), returning to More | `App.tsx`, `useApplicationShell.ts` |
| Chromium, `chromium-desktop`: planning, shell, organization, transfer, accessibility, visual, fidelity | all pass after fixing two stale Spanish locators in the fidelity spec; see flakes below |
| NSIS candidate built from the final web build and sidecar | `FORGE Org Tool_0.1.3_x64-setup.exe`, 20 MiB, sha256 `ca942d5e20874c0919e1f984ec1d5cfac175a5102f0996511409c18c8aa73713`, under `apps/desktop/src-tauri/target/release/bundle/nsis/` (not published; the package version is still 0.1.3) |

## Flakes (not reproduced alone)

- `PA-ORG-001` failed once in a 39-test batch, then passed 5 of 5 alone.
- `FEAT-003B/004 responsive text and keyboard stress` failed once in the fidelity batch, then passed alone.
Both ran in parallel with other heavy specs; no assertion or tolerance was changed.

## Skipped tests (classification)

- Expected platform exclusion (`test.skip` on project name, chromium-desktop vs chromium-mobile): about 20 e2e tests.
- Project configuration (need an env var or capture dir): `PA-PLAN-LEGACY` (`FORGE_E2E_EPIC_LEGACY_FIXTURE`), `ux11-capture` (`FORGE_UX11_CAPTURE_DIR`).
- Retired historical contract: 2 e2e (`PA-PLAN-001` / `PA-PLAN-002` legacy board and dependency panel) and 8 unit tests in `PlanningPage.test.tsx` for the removed manual board. AGENTS rule 15 suggests deleting or re-pointing them: follow-up.

## Blocked / not run

- **Windows installed-app smoke (`desktop-nsis-smoke.ps1`): NOT RUN to completion on this machine.**
  The smoke only isolates `LOCALAPPDATA` for the sidecar database. The WebView2 profile
  (`%LOCALAPPDATA%\com.forge.orgtool`) is resolved by the OS and stayed shared with the developer's real
  installation. The isolated app showed "Provider Supabase - Online", i.e. it used the saved real provider
  choice instead of the empty local one, so no local `forge.db` was created and the smoke failed. The run was
  stopped, the temporary install was uninstalled and the temp folders removed. No data was created or edited
  deliberately, but the app did load the real cloud workspace for a few minutes, so the Product Owner should
  check the real data. To make a local run safe the smoke needs a dedicated WebView2 profile (for example a
  separate Windows user or VM), or the host needs a data-directory override. CI runs it on a clean runner.
- **Android**: no Android SDK, no adb, only Java 8 on this machine. APK build, install and native flows are NOT RUN. Chromium responsive runs are not Android native evidence.
- **Supabase BYOC**: no project and no credentials, Docker daemon not running. Static review only: all 12 public tables have RLS enabled, 44 policies, anon/authenticated privileges revoked then re-granted per table, `forge-bug-attachments` bucket private, 5 MiB, png/jpeg/webp only. Live isolation, permission, auth-error and resume checks are PENDING.
- **Upgrade from 0.1.3, accessibility matrix (themes x widths x text scale), performance measurements, full final suite**: not yet run.

## Security notes so far

`npm audit`: 10 findings. The 2 high ones are `react-router` advisories about SSR rendering and a vendored turbo-stream deserializer; Forge is a client-only SPA, so not exploitable as shipped (follow-up: bump within the 7.x line). `cross-spawn` (critical) and `minimatch` / `typescript-eslint` (moderate) are dev tooling only. No dependency was updated. Tauri capabilities are minimal (desktop: dialog open, fs read-file, notifications; Android: notifications only).

## Gate status so far

ENGINEERING_GATE: NOT_RUN for the final full run (partial results above). FUNCTIONAL, DESIGN_FIDELITY: partial. ACCESSIBILITY, WINDOWS_NATIVE, WINDOWS_INSTALLER (installer builds; install/run NOT verified), UPGRADE, ANDROID_BUILD, ANDROID_NATIVE, BYOC, SECURITY: NOT_RUN or BLOCKED as listed. Global: **BLOCKED / incomplete**.
