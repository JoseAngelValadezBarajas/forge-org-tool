# Changelog

Notable changes to FORGE Org Tool. Versions follow `MAJOR.MINOR.PATCH`; previews carry a `-preview.N` suffix.

## 0.2.0-preview.1

First preview of Forge 0.2.0. It is a **Preview**, not the certified stable 0.2.0 (see the release notes for the
certifications that are still pending). Release notes: [`docs/releases/v0.2.0-preview.1.md`](docs/releases/v0.2.0-preview.1.md).

### Added

- Adaptive application shell (desktop, tablet and phone) on CoreFoundry 1.3.0, with Today and More.
- Inbox as its own screen, New task on the shared capture flow, and the Upcoming month calendar.
- Projects, Project Overview and Board; Epic, Feature and Work item detail; Review.
- Insights and Settings.
- English as the product base language; a Back action in mobile Settings.
- Explicit test isolation for the desktop host (`FORGE_ISOLATED_PROFILE_DIR`) so automated runs never touch a real profile.
- Distribution workflow admits the stable tag `vX.Y.Z` as well as `vX.Y.Z-preview.N`.

### Changed

- All manifests, the OpenAPI contract and the Tauri/Cargo crates are at 0.2.0. `applicationId`/identifier
  `com.forge.orgtool` and the signing identity are unchanged.
- `react-router-dom` 7.18.7; `opentelemetry-api` pinned to 1.45.2.

### Removed

- Tests for capabilities that no longer exist in the product (reviewed one by one; nothing is skipped in the web unit suite).

### Known limitations

- Android native install and exercise on a device: not run.
- Live Supabase (BYOC) certification against a disposable project: not run.
- Installer-over-installer upgrade from a 0.1.3 installer: not run (no official 0.1.3 installer exists).
- Windows native extras (Ctrl+K, themes, display scaling, reminders, import/export, recovery) were exercised in Chromium only.
- The Windows installer carries no Authenticode signature.

## 0.1.3-preview.1

First installable Windows and Android preview. See [`docs/releases/v0.1.3-preview.1.md`](docs/releases/v0.1.3-preview.1.md).
