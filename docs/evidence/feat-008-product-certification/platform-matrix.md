# Platform and gate matrix

| Gate | Status | Evidence / reason |
| --- | --- | --- |
| ENGINEERING_GATE | PASS_WITH_FOLLOWUPS | All commands in the README table green on the final tree. Follow-ups: 8 retired unit tests and 2 retired e2e specs still skipped; 2 unreproduced batch flakes |
| FUNCTIONAL_GATE | PASS_WITH_FOLLOWUPS | Chromium journeys (init, capture, Inbox, dates, Today/Upcoming, project, epic, story/bug, Board, transitions, edit, criteria, attachments, Review, Insights, Settings, import/export, workspace isolation, counters, rejected imports) pass through the real API and SQLite. A single scripted 22-step run with close/reopen on the installed app was not executed |
| DESIGN_FIDELITY_GATE | PASS_WITH_FOLLOWUPS | Fidelity specs pass; no tolerance changed; PO approved FEAT-001..007. Follow-up: Figma frames carry Spanish copy, product is English |
| ACCESSIBILITY_GATE | PASS_WITH_FOLLOWUPS | Existing specs pass: shell themes (dark, light, high contrast), WCAG scan, keyboard and focus, 320/360/375/390 px x 1/1.5/2 text, 44 px targets, contrast audit. System light/dark and a combined themes x widths x scales matrix were not run as one matrix; a screen reader was not used |
| WINDOWS_NATIVE_GATE | NOT_RUN | Installed-app run on this machine would share the real WebView2 profile (see risk R1). PO chose to defer to CI/VM |
| WINDOWS_INSTALLER_GATE | NOT_RUN (build PASS) | NSIS candidate builds from the final code; silent install/start/uninstall not verified |
| UPGRADE_GATE | PASS_WITH_FOLLOWUPS | Data-level upgrade 0.1.3 to candidate verified (`upgrade-report.md`). Installer-over-installer upgrade not run |
| ANDROID_BUILD_GATE | BLOCKED | No Android SDK/adb, JDK 8 only. CI workflow `android-debug.yml` builds an aarch64 debug APK; applicationId and signing untouched |
| ANDROID_NATIVE_GATE | NOT_RUN | No device or emulator. Chromium responsive runs are not Android native evidence |
| BYOC_GATE | NOT_RUN | No Supabase project or credentials; static RLS/storage review only. Live certification pending |
| SECURITY_GATE | PASS_WITH_FOLLOWUPS | `security-report.md`; no secrets in evidence; no dependency changed |

Distinction: the candidate is **compilable** (web, API, Rust, NSIS) but **not distribution-ready** until Windows runtime, Android native and live BYOC are certified.
