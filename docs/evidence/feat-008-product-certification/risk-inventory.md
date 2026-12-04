# Risk inventory

| Id | Risk | Severity | State |
| --- | --- | --- | --- |
| R1 | Desktop test runs could reach the developer's real WebView2 profile and provider | High for certification | **Resolved**: explicit isolated profile, fail-safe, preflight, tests, verified on CI |
| R2 | Installer-over-installer upgrade from 0.1.3 | Medium | Open (NOT_RUN): no official 0.1.3 installer; data-level upgrade verified |
| R3 | Android native install, run and upgrade | Medium | Open (NOT_RUN); debug APK builds in CI |
| R4 | Live Supabase RLS, storage, auth-error and resume behaviour | Medium | Open (NOT_RUN); procedure ready, static review done |
| R5 | `react-router` advisories | Low | **Resolved** (7.18.7) |
| R6 | Locale-driven date formats can mix with English copy | Low | Follow-up with the ES/EN proposal |
| R7 | Retired tests | Low | **Resolved** (removed with reasons, one revived, one added) |
| R8 | Flaky tests found by CI | Low | Two real test defects fixed (PA-PLAN-001, New task focus). Earlier one-off batch flakes (PA-ORG-001, stress) not reproduced and not changed; watch |
| R9 | Installer unsigned, no release notes, no release tag | Low | By design for this phase; release step |
| R10 | Native Windows areas not covered (Ctrl+K, themes, scaling, reminders, import/export, recovery) | Low | Chromium covers them; manual checklist |
| R11 | Dev-only npm findings (`cross-spawn` etc.) | Low | Follow-up with the next tooling update |
| R12 | Accepted backlog: milestones, epic archive/restore, exact completion date, full transition history, Story attachments, density, full i18n, mobile Review filter, CoreFoundry improvements | Accepted | Backlog. Insights still explains that "completed" is an approximation by last update |
