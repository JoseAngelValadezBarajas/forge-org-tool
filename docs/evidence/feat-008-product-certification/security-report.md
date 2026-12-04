# Security report (FEAT-008)

| Area | Finding | Impact | Action |
| --- | --- | --- | --- |
| `react-router` / `react-router-dom` 7.x | Fixed: updated to 7.18.7 (SSR DoS and turbo-stream advisories; they never applied to a client-only SPA). Navigation contracts re-verified (unit, e2e, CI) | None now | Done |
| `cross-spawn` (critical), `minimatch` and the `typescript-eslint` chain (moderate) | Dev tooling only (ESLint), not shipped; `npm audit --omit=dev` reports 0 | None at runtime | Follow-up with the next tooling update; no mass update done |
| Python dependencies | `pip-audit` found `opentelemetry-api` 1.45.1 (ReDoS in `traceparent` parsing, transitive via FastAPI, tracing not enabled). Pinned to 1.45.2 (1.46.0 breaks FastAPI's telemetry hook); `pip-audit` now clean, 149 API tests pass | Low | Done |
| Tauri capabilities | Desktop: `dialog:allow-open`, `fs:allow-read-file`, notifications. Android: notifications only. No shell, no sidecar control, no arbitrary URL | Minimal | None |
| Content-Security-Policy | Desktop `connect-src` allows `http://127.0.0.1` and `https://*.supabase.co`; Android allows only `https://*.supabase.co` | Appropriate | None |
| Supabase (static review) | RLS enabled on all 12 public tables, 44 policies, anon/authenticated privileges revoked then granted per table, attachments bucket private, 5 MiB, png/jpeg/webp only | Low | Live verification pending (no project) |
| Import validation | Covered by `transfer-conformance` Python + TypeScript tests and the e2e import-rejection specs | Low | None |
| Local isolation (finding) | The Windows smoke test isolates only `LOCALAPPDATA` for the sidecar; the WebView2 profile stays shared with a real install, so an "isolated" run can load the developer's real provider choice | Risk of touching real cloud data during local certification | Run the smoke on CI or a VM; consider a data-directory override in the host (needs approval, scope is frozen) |
| Secrets | No credentials, tokens, `.env` or local paths were added to commits or evidence; this folder holds no screenshots of real data | None | None |

No dependency was updated; CoreFoundry remains at 1.3.0.

Android debug manifest: `INTERNET`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `DUMP` (debug tooling); the debug build allows cleartext for the dev server and the release manifest must be re-checked at release time. Import validation, attachment access and RLS: unchanged and covered as above. Distribution: no signing keys, tokens or `.env` were touched.
