# Manual install and test procedure (candidate artifacts)

Use a clean Windows user profile or a VM. Do not use a machine that has a real Forge install: the WebView2 profile is shared per Windows user.

## Windows (NSIS)
1. Build: `npm run build`, `powershell -File apps/desktop/package_sidecar.ps1`, `npm run desktop:build:nsis`. The installer is `apps/desktop/src-tauri/target/release/bundle/nsis/FORGE Org Tool_0.1.3_x64-setup.exe` (sha256 in the README). The version label is still 0.1.3; bump it with the release tooling before a real release.
2. Silent install to a scratch folder: `setup.exe /S /D=<folder>`; or run it normally.
3. Start. Expect Today, provider "Local DB", an Inbox project. Create a task, a project, an epic, a story and a bug with a screenshot; close and reopen: all must persist (`%LOCALAPPDATA%\ForgeOrgTool\data\forge.db`).
4. Resize to 960x640 and larger, collapse the sidebar, press Ctrl+K, switch themes (Settings > Appearance), set display scaling to 150% and 200%.
5. Import and export a workspace (Settings > Import and export).
6. Upgrade: install 0.1.3, create data, install the candidate over it, verify the data and that a `.bak` appears beside `forge.db`.
7. Uninstall with `uninstall.exe`; user data under `%LOCALAPPDATA%\ForgeOrgTool` is kept by design.

## Android
No APK was built here (no Android SDK, adb or JDK 17+). CI builds a debug APK with `.github/workflows/android-debug.yml` (target aarch64). To test: install the artifact on a device or emulator with `adb install`, confirm the provider is Supabase (cloud only), sign in with a test project, and run the journey. Android native stays NOT_RUN until then.
