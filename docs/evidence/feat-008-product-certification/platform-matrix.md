# Platform and gate matrix

| Gate | Status | Evidence / reason |
| --- | --- | --- |
| ENGINEERING_GATE | PASS | Every command in the README table is green on the final tree, locally and in CI (api, web, desktop). Warning: Vitest must be run from `apps/web` |
| FUNCTIONAL_GATE | PASS_WITH_FOLLOWUPS | Chromium journeys (capture, Inbox, dates, Today/Upcoming, projects, epics, Story/Bug, Board, transitions, edit, criteria, attachments, Review, Insights, Settings, import/export, workspace isolation, counters, rejected imports) plus the installed-app journey on Windows. A single scripted run of all 22 steps on the installed app was not executed |
| DESIGN_FIDELITY_GATE | PASS_WITH_FOLLOWUPS | Fidelity specs pass with unchanged tolerances; no design iteration. Follow-up: Figma frames carry Spanish sample copy, the product is English |
| ACCESSIBILITY_GATE | PASS_WITH_FOLLOWUPS | Existing specs pass: shell themes (dark, light, high contrast), WCAG scan, keyboard and focus, 320/360/375/390 px x 1/1.5/2 text, 44 px targets, contrast audit. System light/dark as separate cases, a single themes x widths x scales matrix and a screen reader were not run |
| WINDOWS_NATIVE_GATE | PASS_WITH_FOLLOWUPS | Real WebView2 on a clean CI runner: startup, sidecar, SQLite, journey, persistence, single instance, window size. Not run natively: Ctrl+K, themes, display scaling, reminders, import/export, error/recovery |
| WINDOWS_INSTALLER_GATE | PASS_WITH_FOLLOWUPS | Clean silent install, run, graceful close and uninstall that keeps the database and attachments, in an isolated profile on CI. Installer is unsigned and the label is 0.2.0 |
| UPGRADE_GATE | PASS_WITH_FOLLOWUPS | Data-level upgrade from a database made by the real 0.1.3 code verified (`upgrade-report.md`). Installer-over-installer from 0.1.3 NOT_RUN: no official 0.1.3 installer exists (no tags or releases) |
| ANDROID_BUILD_GATE | PASS_WITH_FOLLOWUPS | Debug APK compiled in CI (`android-report.md`); applicationId and signing untouched. A signed release APK was not produced |
| ANDROID_NATIVE_GATE | NOT_RUN | No device or emulator. Chromium responsive runs are not Android native evidence |
| BYOC_GATE | NOT_RUN | No disposable Supabase project. Static RLS/storage review plus a reproducible procedure (`docs/operations/byoc-certification-procedure.md`) |
| SECURITY_GATE | PASS_WITH_FOLLOWUPS | `security-report.md`; 0 production vulnerabilities; residual dev-tooling findings documented; no secrets in evidence |

Distinction: the candidate is **compilable** (web, API, Rust, NSIS, debug APK) and the Windows installed path is verified on a
clean runner, but it is **not distribution-ready** until Android native, the installer upgrade and BYOC are certified and
release signing is done.
