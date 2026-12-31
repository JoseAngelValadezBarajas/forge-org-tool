#!/usr/bin/env bash
# Rehearses the ADR-0005 rollback in a throwaway worktree. Nothing is pushed and no component moves.
# Usage (from the repository root): bash docs/evidence/cf-002/rollback-rehearsal.sh <empty-dir> <base> <head>
set -uo pipefail
dir=$1
# Resolved here: inside the worktree a name like HEAD would mean something else.
base=$(git rev-parse --verify "$2^{commit}") || exit 1
head=$(git rev-parse --verify "$3^{commit}") || exit 1
echo "base=$base head=$head"
git worktree add --quiet --detach "$dir" "$base" || exit 1
cd "$dir" || exit 1
say() { printf '%s\n' "$*"; }
gate() { "$@" >"$dir.log" 2>&1; local code=$?; say "  $* -> exit $code"; [ $code = 0 ] || tail -8 "$dir.log"; }

say "A. Revert of the whole change, merged as one squash commit"
git merge --squash --quiet "$head" >/dev/null && git commit --quiet --no-verify -m squash || exit 1
say "  files changed by the squash: $(git diff --name-only "$base" HEAD | wc -l)"
git revert --no-edit HEAD >/dev/null
say "  files differing from base after revert: $(git diff --name-only "$base" HEAD | wc -l)"

say "B. Synthetic phase: new workspace plus lockfile change, then revert"
git reset --quiet --hard "$head"
before=$(git hash-object package-lock.json)
# The lockfile still carries extraneous entries under the planned paths; F1 has to drop them.
node -e '
const fs = require("fs");
const lock = JSON.parse(fs.readFileSync("package-lock.json"));
for (const [key, value] of Object.entries(lock.packages))
  if (value.extraneous) delete lock.packages[key];
fs.writeFileSync("package-lock.json", JSON.stringify(lock, null, 2) + "\n");'
mkdir -p packages/ui
printf '{ "name": "@forge-org/ui", "private": true, "version": "0.0.0", "scripts": { "build": "node -e 0" } }\n' >packages/ui/package.json
node -e '
const fs = require("fs");
const p = JSON.parse(fs.readFileSync("package.json"));
p.workspaces.push("packages/ui");
p.scripts["build:packages"] += " && npm run build --workspace=@forge-org/ui";
fs.writeFileSync("package.json", JSON.stringify(p, null, 2) + "\n");'
gate npm install --package-lock-only --ignore-scripts
git add -A && git commit --quiet --no-verify -m "synthetic phase"
say "  lockfile changed: $([ "$(git hash-object package-lock.json)" != "$before" ] && echo yes || echo no)"
gate npm ci
gate node --test tooling/checks/public-package-boundary.test.mjs tooling/checks/workspace-lifecycle-order.test.mjs
if npm run test:architecture >"$dir.log" 2>&1; then say "  empty package accepted by design checks: UNEXPECTED"; else
  say "  empty package rejected by design checks (expected): $(grep -m1 -o 'Build packages/ui[^\"]*' "$dir.log")"; fi
git revert --no-edit HEAD >/dev/null
say "  files differing from head after revert: $(git diff --name-only "$head" HEAD | wc -l)"
say "  lockfile identical: $([ "$(git hash-object package-lock.json)" = "$before" ] && echo yes || echo no)"
rm -rf packages/ui
gate npm ci
gate npm test
gate npm run build
say "  workspace link left behind: $([ -e node_modules/@forge-org/ui ] && echo yes || echo no)"
