# Release checklist (not executed: no tag, no release, no merge)

- [x] Prettier, ESLint, typecheck, build, architecture, tokens, design-system
- [x] Web unit, API, Rust, clippy, Ruff
- [x] Full Chromium suite, 0 failures
- [x] Data upgrade 0.1.3 to candidate, with backup
- [x] No credentials or real data in evidence
- [ ] Windows installed-app smoke on a clean profile/VM (CI `release-preview.yml`)
- [ ] Installer-over-installer upgrade
- [ ] Android debug APK from CI, installed and exercised on a device
- [ ] Live Supabase certification with a throwaway project
- [ ] Product Owner check of real data after the R1 incident
- [ ] Version bump to 0.2.0 via the release tooling, release notes
