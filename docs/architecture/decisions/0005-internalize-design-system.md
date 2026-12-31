# ADR-0005: Internalize the consumed design system, CoreFoundry frozen at 1.3.0

**Status: accepted 2026-12-30 (CF-001, option B); freeze confirmed by the owner 2026-12-31. Prepared in CF-002/F0. F1 (workspaces and nine icons), F2 (theme scope, system-theme hook and nine V2 components) F3 (forms, SectionHeader, Breadcrumbs), F4 (overlays), F5 (gallery and registry; `forge-ui` and `forge-icons` removed) and F6 (tokens and Theme Engine; `forge-tokens` removed) are done.**

## Context

The app imports 26 components and one hook from `forge-ui`, four icons and three Theme Engine functions. Releasing a visual change takes a publish cycle of three packages in another repository. Evidence: `docs/evidence/cf-001/`.

Another consumer exists: [FormiAI-App](https://github.com/JoseAngelValadezBarajas/FormiAI-App) pins all three packages at 1.2.0 and uses components Forge does not (`KbdV2`, `TableV2`, `ToggleButtonV2`, `ToolbarV2`). Exact pins and immutable npm versions mean a freeze does not break it, but it would receive no fixes or features. Unknown third-party consumers cannot be ruled out: the packages are public.

## Decision

- CoreFoundry remains the active design system in Figma. Its packages take no further functional evolution after **1.3.0**.
- FormiAI-App stays on 1.2.0 for now and gets its own migration later.
- No published package or version is removed, unpublished or deprecated by this decision.
- The consumed source (tag `packages-v1.3.0`, commit `11f02a1`, Apache-2.0, attributed in `NOTICE` when copied) moves, with its tests, into private local workspaces: `packages/ui` (`@forge-org/ui`, including the icons it needs) and `packages/tokens` (`@forge-org/tokens`).
- The move changes no code, class name, CSS variable or behaviour. V1 to V2 upgrades and redesigns are separate work.
- `DialogV2` and `DropdownMenuV2` (and `PopoverV2`, if ever used) share the overlay layer stack held in module state. They move in one change and are never imported from two packages.

## Sequence

| Phase | Moves                                                                                                     | Leaves the app            |
| ----- | --------------------------------------------------------------------------------------------------------- | ------------------------- |
| F1    | workspaces, build order, the icons needed                                                                 |                           |
| F2    | theme scope, system-theme hook, display, surface, status, feedback, action and navigation-item components |                           |
| F3    | form components, `SectionHeader`, `Breadcrumbs`                                                           |                           |
| F4    | `DialogV2`, `DropdownMenuV2`, `TooltipV2`, `layer`, `position`                                            |                           |
| F5    | component gallery and parity registry adapted                                                             | `forge-ui`, `forge-icons` |
| F6    | tokens and Theme Engine                                                                                   | `forge-tokens`            |

Tokens go last because the published `forge-ui` loads its own token stylesheet.

## Exit gate of every phase

`npm test`, lint, format, typecheck and build pass; `test:e2e:full` has no new failure; `test:e2e:baseline` matches, or a person accepts each difference; the Windows and Android CI jobs pass; bundle growth is explained.

## Rollback

- One phase is one pull request, merged as one commit. Rolling back is `git revert` of that commit followed by `npm ci`; later phases are reverted first, newest to oldest.
- The published 1.3.0 packages are never unpublished or changed, so every earlier lockfile stays installable.
- No API, database or stored-preference change belongs to this migration, so there is no data to roll back.
- Roll back on any unexplained screenshot difference, new E2E or accessibility failure, platform job failure, or a shipped defect traced to the phase.
- No product release is cut from a half-finished phase. F1 rehearses the revert on a throwaway branch.

## Consequences

Forge owns the code, the tests and the token engine. It loses the upstream Firefox and WebKit certification unless that is ported. Rules 3 and 12 of `AGENTS.md` change; ADR-0002 and ADR-0004 are superseded in part.
