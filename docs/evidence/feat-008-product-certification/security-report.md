# Security report (FEAT-008)

| Area | Finding | Impact | Action |
| --- | --- | --- | --- |
| `react-router` / `react-router-dom` 7.x (2 high advisories) | SSR route-manifest DoS and a vendored turbo-stream deserializer prototype pollution | Not reachable: Forge is a client-only SPA, no SSR or framework mode | Follow-up: bump within 7.x. Not changed now |
| `cross-spawn` (critical), `minimatch`, `typescript-eslint` chain (moderate) | Dev tooling only, not shipped | None at runtime | Follow-up with the next tooling update |
| Python API dependencies | Pinned by `uv.lock`; no audit tool available offline | Unknown | Run `pip-audit` or `uv audit` in CI |
| Tauri capabilities | Desktop: `dialog:allow-open`, `fs:allow-read-file`, notifications. Android: notifications only. No shell, no sidecar control, no arbitrary URL | Minimal | None |
| Content-Security-Policy | Desktop `connect-src` allows `http://127.0.0.1` and `https://*.supabase.co`; Android allows only `https://*.supabase.co` | Appropriate | None |
| Supabase (static review) | RLS enabled on all 12 public tables, 44 policies, anon/authenticated privileges revoked then granted per table, attachments bucket private, 5 MiB, png/jpeg/webp only | Low | Live verification pending (no project) |
| Import validation | Covered by `transfer-conformance` Python + TypeScript tests and the e2e import-rejection specs | Low | None |
| Local isolation (finding) | The Windows smoke test isolates only `LOCALAPPDATA` for the sidecar; the WebView2 profile stays shared with a real install, so an "isolated" run can load the developer's real provider choice | Risk of touching real cloud data during local certification | Run the smoke on CI or a VM; consider a data-directory override in the host (needs approval, scope is frozen) |
| Secrets | No credentials, tokens, `.env` or local paths were added to commits or evidence; this folder holds no screenshots of real data | None | None |

No dependency was updated; CoreFoundry remains at 1.3.0.
