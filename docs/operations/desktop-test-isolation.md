# Desktop test isolation (R1)

## What went wrong

The Windows smoke test isolated only `LOCALAPPDATA`, which moved the SQLite database. The WebView2 profile is
resolved by Windows from the user's known folders, so the "isolated" app opened the developer's real profile:
its `localStorage` held the saved storage provider (Supabase), so the run showed "Provider Supabase - Online"
and talked to the real cloud project instead of an empty local database. Found on 2026-12-04 during FEAT-008.

## The mechanism

Set `FORGE_ISOLATED_PROFILE_DIR` to an absolute, new (or previously isolated) directory before starting the desktop
host. Everything the host persists then lives under that one directory:

| Path                                       | Content                                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| `data/forge.db` (+ attachments next to it) | SQLite and attachments                                                                |
| `webview/`                                 | the WebView2 profile: localStorage, IndexedDB, cookies, saved provider, auth sessions |
| `logs/`, `tmp/`                            | host diagnostics, sidecar temporary files (`TEMP`/`TMP`)                              |
| `isolation-report.json`                    | effective paths and identifier, no token or port                                      |
| `.forge-isolated-profile`                  | marker that allows reuse of the directory (close and reopen)                          |

The host also uses its own application identifier (`<production id>.isolated.<hash of the path>`), so the
single-instance lock cannot hand a launch to a running real installation. Credentials are not stored outside the
WebView2 profile (no OS credential store is used), so they are isolated with it.

## Fail safe

With the variable set, the host starts only if isolation is guaranteed. It exits with code 2, before creating or
opening anything, when the path is relative, contains `..`, equals or contains `%LOCALAPPDATA%` or its ancestors,
lies inside `%LOCALAPPDATA%\ForgeOrgTool` or the real identifier folder, or is an existing non-empty directory that
a previous isolated run did not mark. There is no fallback to the real profile.

The real per-user folder is derived from both `LOCALAPPDATA` and `USERPROFILE\AppData\Local`. The first CI run of this
mechanism showed why: the smoke overrides `LOCALAPPDATA`, so a check based on that variable alone treated the real
profile as an ordinary path and did not refuse it. A regression test now covers the overridden case.

Production mode (variable unset) is unchanged: same database path, same WebView2 profile, same preferences.

## Smoke preflight

`tooling/release/desktop-nsis-smoke.ps1` sets the variable to a fresh directory inside its temporary root and,
before any UI operation, (1) starts the installed host with the variable pointing at the real profile and requires
a refusal that leaves the real folder untouched, (2) reads `isolation-report.json` and requires every path to be
inside this run's directory and none inside the real Forge folders, and (3) requires the UI to report the Local DB
provider and aborts if any Supabase status is visible.

## Regression tests

- Rust: `forge-org-desktop-policy` `isolation::tests` (layout, real-profile and ancestor refusal, relative and `..`
  paths, per-root identifiers, refusal of unmarked non-empty directories, report escaping, no token).
- Node: `tooling/release/desktop-isolation-contract.test.mjs` (single variable name, refusal exit, explicit WebView2
  directory, unchanged production paths, preflight order inside the smoke script).

## Rules for local runs

Use this variable, never `LOCALAPPDATA` alone. Use only throwaway Supabase projects and credentials created for
testing. Do not launch the app automatically on a machine whose real profile you cannot afford to touch unless the
preflight above is in place.
