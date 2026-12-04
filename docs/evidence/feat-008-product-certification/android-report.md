# Android candidate report

Built by CI (`Android Debug APK`, `.github/workflows/android-debug.yml`), not locally: this machine has no Android SDK,
adb or JDK 17+. Nothing was installed on a device or emulator.

| Item | Value |
| --- | --- |
| Commit built | `9f94403` (version 0.2.0). The run for the final commit is listed in the README |
| Workflow run | https://github.com/JoseAngelValadezBarajas/forge-org-tool/actions/runs/47402102621 |
| Artifact | `forge-android-debug-<sha>` containing `app-universal-debug.apk` |
| Size | 135,160,007 bytes (debug, unoptimised) |
| sha256 | `a8c02f2a0421c6e68d75bf5f3a0bfc7e42085b4a9e099e4fba7d85340fa38d87` |
| Application id | `com.forge.orgtool` (unchanged) |
| Version | 0.2.0 present in the manifest |
| ABIs | `arm64-v8a` only |
| Permissions | `INTERNET`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK` (notification scheduling) and `DUMP` (added by debug tooling) |
| Signing | Debug key. Signing identity untouched |
| Dev URLs embedded | none: the workflow fails the build if `10.0.2.2` or `127.0.0.1:5173` appear in the APK |
| CSP (Android) | `default-src 'self'; img-src 'self' blob: data:; connect-src 'self' https://*.supabase.co` |
| Local SQLite | not packaged: Android is cloud-only |

Distinctions:
- **Debug APK compiled**: yes (above).
- **Release APK signed**: not produced. The release signing identity lives in the protected `release` environment and was not touched.
- **Native install, run and upgrade over an existing install**: NOT_RUN (no device). Never uninstall an existing build to resolve a signature conflict: a debug-signed APK cannot update a release-signed install. Use a clean device or emulator.
- `usesCleartextTraffic` appears in the debug manifest (development URLs); the release build must be checked for it at release time.

## Manual checklist (Product Owner, about 10 minutes)
1. Download the artifact from the run above and `adb install` it on a clean device or emulator.
2. Start; confirm the provider is Supabase (cloud) and no Local DB option works. Sign in with a throwaway test project, not the real one.
3. Create a workspace, project, epic and story; reload the app; confirm persistence.
4. Check the bottom navigation at normal and large system text; Settings shows Back to More.
5. Turn on the daily reminder and grant notifications; confirm the system prompt.
6. Rotate, background and reopen the app; no data loss.
