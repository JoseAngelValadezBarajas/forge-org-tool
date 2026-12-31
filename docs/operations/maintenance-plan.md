# Maintenance plan

Maintenance mode: fixes, security updates and release upkeep. No new features or speculative refactors.

## Order of work

1. Release blockers: cloud move of work items; Android signing and device test.
2. Repository settings (owner): Dependabot alerts and security updates, protection of `main` with the `Quality` jobs
   required, reviewers on the `release` environment.
3. Pending dependency updates (#64 npm, #51 cargo, #48 Python, #46 actions), one group at a time with CI.
4. Visible defects #54 and #55, then #56.

## Routine

| When                              | What                                                                                |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| Monthly                           | Dependency updates, `npm audit`, Rust and Python advisories                         |
| Every change                      | `Quality` green; Android build when its paths change                                |
| Every change to the design system | `npm run test:e2e:baseline` on Windows; a person accepts each screenshot difference |
| Before a release                  | [Distribution checklist](distribution-checklist.md)                                 |
| Once a year                       | Check that the Android keystore backup can be restored                              |

## Design system

`packages/ui` and `packages/tokens` are now owned by Forge. Upstream CoreFoundry stays at 1.3.0; a fix needed here is
made here. FormiAI is unaffected and keeps its own versions.

## Intermittent failures

Record each one with its trace in an issue. Rerun a failed job at most once, after reading why it failed. Do not add
retries, tolerances or longer timeouts to make a failure disappear. `ERR_CONNECTION_TIMED_OUT` in local browser tests
is worth investigating if it ever shows up in CI.

## Updating cloud users

A schema change is a new file in `supabase/migrations` that each owner applies to their own project. Release notes must
say so, with the verification script and the way back.
