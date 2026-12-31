#!/usr/bin/env bash
# Reverts the real F1 commit in a throwaway worktree and checks the result. Nothing is pushed.
# Usage (from the repository root): bash docs/evidence/cf-002/f1-rollback.sh <empty-dir> <base> <f1-head>
set -uo pipefail
dir=$1
base=$(git rev-parse --verify "$2^{commit}") || exit 1
head=$(git rev-parse --verify "$3^{commit}") || exit 1
echo "base=$base head=$head"
git worktree add --quiet --detach "$dir" "$base" || exit 1
cd "$dir" || exit 1
say() { printf '%s\n' "$*"; }
gate() { "$@" >"$dir.log" 2>&1; local code=$?; say "  $* -> exit $code"; [ $code = 0 ] || tail -15 "$dir.log"; }
bundle() { for f in apps/web/dist/assets/index-*.{js,css}; do say "  ${f##*.} $(wc -c <"$f") bytes, gzip $(gzip -9c "$f" | wc -c)"; done; }

say "F1 merged as one commit"
git merge --squash --quiet "$head" >/dev/null && git commit --quiet --no-verify -m f1 || exit 1
gate npm ci
gate npm run build
bundle
say "Revert"
git revert --no-edit HEAD >/dev/null || exit 1
say "  files differing from base: $(git diff --name-only "$base" HEAD | wc -l)"
# Ignored build output of the reverted workspaces is not tracked by git.
rm -rf packages/ui packages/tokens
gate npm ci
gate npm test
gate npm run build
bundle
gate npm run test:e2e:baseline
say "  workspace links left behind: $(ls -d node_modules/@forge-org/{ui,tokens} 2>/dev/null | wc -l)"
