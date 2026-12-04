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
