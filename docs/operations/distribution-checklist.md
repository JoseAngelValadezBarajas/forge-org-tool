# Distribution checklist

Use with [releasing-preview.md](releasing-preview.md), which describes how to run the release workflow. Every step that
publishes needs the owner's approval.

## Before the tag

- [ ] `Quality` is green on the exact commit to be tagged.
- [ ] Versions agree (`node tooling/release/release-version.mjs`).
- [ ] Release notes in `docs/releases/` list every known limitation and the signing state of each artifact.
- [ ] `npm audit --omit=dev` reports nothing; other open advisories are reviewed.
- [ ] No open release blocker (see the latest certification in `docs/evidence/`).
- [ ] The `release` GitHub Environment has required reviewers.
- [ ] Android: the four `ANDROID_*` secrets exist and the keystore has an offline backup.
- [ ] Windows: decide between Authenticode signing and publishing as unsigned.

## After the workflow

- [ ] Download the artifacts and check them against `SHA256SUMS.txt`.
- [ ] Windows: install on a clean profile; create, edit, restart, uninstall; user data is kept.
- [ ] Windows: Ctrl+K, themes, display scaling, reminders, import/export.
- [ ] Android: install on a device, sign in to a test Supabase project, run the journey, move a work item between
      projects. Never uninstall an existing build to get around a signature conflict.
- [ ] Publish the GitHub Release by hand, marked as pre-release for a preview.

## If something goes wrong

Unpublish the GitHub Release, keep the tag and artifacts for diagnosis, and release a new preview number. Do not reuse
a tag.
