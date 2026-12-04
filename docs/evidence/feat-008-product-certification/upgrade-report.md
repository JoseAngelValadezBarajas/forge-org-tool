# Upgrade report: Forge 0.1.3 to the 0.2.0 candidate

Method (all isolated, synthetic data, no production database):

1. Check out the real 0.1.3 release commit (`ff6a425`, "release: prepare Forge 0.1.3 Preview 1") into a throwaway git worktree outside the repository.
2. Seed a SQLite database through the 0.1.3 HTTP API with its own contracts: 2 workspaces, 1 project, 1 epic, 2 stories, 1 bug with a PNG screenshot (base64 upload), 2 acceptance criteria, 2 subtasks, 1 dependency, 1 workspace tag. Schema versions recorded by 0.1.3: 1 and 5.
3. Copy the database and its `bug-attachments` folder, open the copy with the current code (`FORGE_DATABASE_PATH`) and read everything back through the current API.

Result:

| Check | Result |
| --- | --- |
| Schema versions | 1, 5 before; 1, 5, 6 after (v6 = feature due date) |
| Row counts of every pre-existing table | none decreased |
| Workspaces, project, epic, stories, bug and their kinds/statuses | all present |
| Criteria / subtasks / dependency / tag | 2 / 2 / 1 / 1 preserved |
| Bug screenshot | present, 70 bytes, sha256 matches the stored digest |
| Create a work item with a due date after the upgrade | 201 |
| Pre-migration backup | `forge.db.pre-migration-<timestamp>.bak` created next to the database |
| Reopening the upgraded database | succeeds, no further migration |
| Retired product-area tables (`runs`, `decisions`, ...) | created empty by the legacy schema; data of retired areas is not exposed in the UI |

Not covered: user preferences live in the WebView2 `localStorage` and were not migrated by any step (the 0.2.0 keys are additive); history of status transitions is not stored by either version; an installer-over-installer upgrade from 0.1.3 was not run: no official 0.1.3 installer exists (no tags or releases), and the 0.1.3 host cannot be run safely on a machine with a real profile because it has no isolation support. To do it: build the 0.1.3 installer from commit `ff6a425` on a clean runner or VM, install it, create data, install the candidate over it with the same silent `/S` flow and verify the data, attachments and the pre-migration backup.

Recovery: the backup file beside `forge.db` is a full copy made before migrating. To roll back, close Forge, restore the `.bak` as `forge.db` and reinstall 0.1.3. The upgrade does not drop or rewrite existing tables.

Existing automated coverage that stays green: `apps/api/tests/test_migrations.py` (interrupted backup retry, unknown future schema rejected without mutation, idempotent due-date migration) and the legacy-epic fixture acceptance.
