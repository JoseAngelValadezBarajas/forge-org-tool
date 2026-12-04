# Risk inventory

| Id | Risk | Severity | State |
| --- | --- | --- | --- |
| R1 | The desktop WebView2 profile is shared per Windows user, so any local run of an "isolated" install uses the real saved provider and can reach real cloud data. The smoke script isolates only the sidecar database | High for certification hygiene, none for end users | Open. Run on CI/VM; consider a host data-directory override (needs approval) |
| R2 | Native Windows runtime, installer, installer-over-installer upgrade not verified | Medium | Open (NOT_RUN) |
| R3 | Android build and native flows unverified locally | Medium | Open; CI builds the debug APK |
| R4 | Live Supabase RLS, storage, auth-error and resume behaviour unverified | Medium | Open; static review only |
| R5 | `react-router` 7.x advisories (SSR only) | Low | Follow-up: bump within 7.x |
| R6 | Locale-driven date formats can mix with English copy | Low | Follow-up with ES/EN proposal |
| R7 | Retired tests (2 e2e, 8 unit) still in tree | Low | Follow-up |
| R8 | Two unreproduced batch flakes | Low | Watch; rerun alone passes |
| R9 | Installer label is 0.1.3 | Low | Version bump belongs to the release step |
| R10 | Mobile Review has no project filter; accepted backlog (milestones, epic archive, completion date, transition history, story attachments, density, full i18n, CoreFoundry improvements) | Accepted | Backlog. Insights still states that "completed" is an approximation by last update |
