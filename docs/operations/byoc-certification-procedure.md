# BYOC certification procedure (disposable Supabase project)

Status of the gate: **NOT_RUN** until a throwaway project exists. This procedure is reproducible and needs no
secret in the repository, in chat, in logs, in screenshots or in evidence.

## Rules

- Create a **new, disposable** Supabase project only for this run. Never use the Product Owner's real project.
- Keep the project URL, anon key and test passwords only in your shell or the app's own settings screen. Do not paste
  them into issues, commits, reports or screenshots. Redact them if a screenshot is unavoidable.
- Use an isolated desktop profile for any desktop run (`FORGE_ISOLATED_PROFILE_DIR`, see
  `desktop-test-isolation.md`) or Chromium, never a profile that holds real provider settings.
- Delete the project when finished.

## 1. Prepare the project

1. In the Supabase dashboard create the project and two Auth users with email and password: `user-a` and `user-b`
   (throwaway addresses, strong random passwords, email confirmation off for the test).
2. Apply the official migrations in order from the SQL editor: `supabase/migrations/20261026_byoc_0001.sql`
   through `20261119_byoc_0007.sql`. Stop at the first error and record it.
3. Run `supabase/verify/20261119_byoc_0006_0007_verify.sql` (read-only). Expect: `due_date | date | YES`,
   `features_due_date_idx`, the commit RPCs as security definer, the others as invoker, and `mentions_due_date = true`.
4. Confirm in Storage that bucket `forge-bug-attachments` exists, is **private**, with a 5 MiB limit and
   png/jpeg/webp only.

## 2. Run the app against it

Start Forge (isolated profile), open Settings > Storage, choose Supabase and enter the URL and anon key.

| Step            | Do                                                                                                                      | Expect                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Auth            | Sign in as `user-a`; try a wrong password                                                                               | Signed in; a clear auth error and no session after the wrong password                                                                   |
| CRUD            | Create workspace, project, epic, story, bug, subtasks, criteria, a dependency; edit, change status, archive and restore | Everything persists after reload; counters match                                                                                        |
| Attachments     | Upload a PNG screenshot to the bug; reload; open it                                                                     | It renders; it is not publicly reachable (the object URL without a session fails)                                                       |
| Import/export   | Export JSON and ZIP; import into a second workspace                                                                     | Same content; attachments preserved; a corrupt file is rejected without writes                                                          |
| Isolation       | Sign out, sign in as `user-b`                                                                                           | `user-b` sees none of `user-a`'s workspaces, projects or attachments                                                                    |
| Roles           | As `user-a` add `user-b` to a workspace as `viewer` (SQL editor, `workspace_members`)                                   | `user-b` can read, and every write is rejected with a permission error shown to the user                                                |
| Direct API      | With `user-b`'s token request `user-a`'s rows and storage paths via the REST/Storage endpoints                          | Empty results or 4xx, never data                                                                                                        |
| Connection loss | Disconnect the network while editing, then reconnect                                                                    | A visible error, no silent loss, no duplicate writes; the app resumes after reconnecting                                                |
| Session expiry  | Let the session expire or sign out remotely                                                                             | The app asks to sign in again without exposing data                                                                                     |
| Provider switch | Switch to Local DB and back                                                                                             | The local database is separate and the cloud data is unchanged. **Nothing is copied or synchronised automatically**, and the UI says so |

## 3. Record the result

Record pass/fail per row, the commit under test, the date and the Supabase Postgres version. Do not record keys, URLs
with project references, emails or tokens. Mark `BYOC_GATE` as PASS only if every row passes on the final commit;
otherwise PASS_WITH_FOLLOWUPS with the failing rows, or BLOCKED.
