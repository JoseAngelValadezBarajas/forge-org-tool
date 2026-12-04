# Release checklist (not executed: no tag, no release, no merge)

- [x] Prettier, ESLint, typecheck, build, architecture, tokens, design-system
- [x] Web unit (490), API (149), Rust (15 + 4), clippy, Ruff
- [x] Full Chromium suite and CI Quality (api, web, desktop)
- [x] Versions coherent at 0.2.0 (no tag)
- [x] Dependencies audited (0 production vulnerabilities)
- [x] Windows installed-app smoke on a clean CI runner, uninstall keeps data
- [x] Data upgrade 0.1.3 to candidate, with backup
- [x] No credentials or real data in evidence
- [ ] Installer-over-installer upgrade from a 0.1.3 installer
- [ ] Windows native extras on a clean profile: Ctrl+K, themes, display scaling, reminders, import/export, recovery
- [ ] Android debug APK installed and exercised on a device (checklist in `android-report.md`)
- [ ] Live Supabase certification with a disposable project
- [ ] Release signing (Windows and Android) in the protected `release` environment
- [ ] Release notes (`docs/releases`), operations doc and tag, owner-controlled

## FEAT-009 distribution decision

- **Confirmed by the Product Owner**: FEAT-001 to FEAT-007 approved; FEAT-008B accepted with its documented limitations.
- **Not confirmed (stay NOT_RUN, no evidence invented)**: Android native install, live Supabase (BYOC) certification,
  installer-over-installer upgrade from a 0.1.3 installer.
- **Decision**: because those certifications are missing, the distribution is the preview `v0.2.0-preview.1`, not the
  stable `v0.2.0`. The workflow and `release-version.mjs` already admit `v0.2.0`, so the stable tag only needs the
  gates above to be satisfied and recorded here.
- Windows installer: no Authenticode signature, published with that condition stated. Android: signed release APK
  with the existing upload key; a debug APK is never attached to a release.
