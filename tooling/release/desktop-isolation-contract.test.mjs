import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// R1 (FEAT-008B): an "isolated" desktop test run once reused the developer's real WebView2
// profile and loaded their real storage provider. These contracts keep the fix in place.
const root = path.resolve(import.meta.dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const smoke = read('tooling/release/desktop-nsis-smoke.ps1');
const host = read('apps/desktop/src-tauri/src/lib.rs');
const isolation = read('apps/desktop/src/isolation.rs');

test('the isolation variable has one documented name used by host, smoke and docs', () => {
  assert.match(isolation, /pub const ISOLATION_ENV: &str = "FORGE_ISOLATED_PROFILE_DIR";/);
  assert.ok(smoke.includes('FORGE_ISOLATED_PROFILE_DIR'));
  assert.ok(
    read('docs/operations/desktop-test-isolation.md').includes('FORGE_ISOLATED_PROFILE_DIR'),
  );
});

test('the host refuses to start rather than fall back to the real profile', () => {
  assert.match(host, /refused to start/);
  assert.match(host, /std::process::exit\(2\)/);
  // Isolated mode builds the window itself with an explicit WebView2 data directory.
  assert.match(host, /\.data_directory\(profile\.webview\.clone\(\)\)/);
  assert.match(host, /window\.create = false/);
  assert.match(host, /context\.config_mut\(\)\.identifier = profile\.identifier/);
});

test('production persistence locations are unchanged when isolation is off', () => {
  assert.match(host, /database_path\(Path::new\(&local_app_data\)\)/);
  assert.match(host, /\.join\("ForgeOrgTool"\)/);
});

test('the smoke test isolates the profile and verifies paths and provider before any operation', () => {
  const set = smoke.indexOf('$env:FORGE_ISOLATED_PROFILE_DIR = $isolatedProfile');
  const launch = smoke.indexOf(
    '$process = Start-Process -FilePath $installedApp.FullName -PassThru',
  );
  const paths = smoke.indexOf('Assert-ForgeIsolation (Get-Content');
  const provider = smoke.indexOf('Assert-ForgeLocalProvider $root');
  const firstOperation = smoke.indexOf("'Capture a task'");
  assert.ok(set > 0 && set < launch, 'the profile variable is set before the app starts');
  assert.ok(launch < paths && paths < provider, 'paths are checked, then the provider');
  assert.ok(
    provider <
      smoke.indexOf(
        "Wait-ForgeAutomationElement $root ([System.Windows.Automation.ControlType]::Edit) 'Capture a task'",
      ),
  );
  assert.ok(firstOperation > provider);
  assert.match(smoke, /Supabase/);
  assert.match(smoke, /did not refuse an isolated profile that points at the real Forge data/);
});

test('the smoke test proves that uninstalling keeps user data', () => {
  const uninstall = smoke.indexOf("ArgumentList '/S' -Wait -PassThru");
  assert.ok(uninstall > 0, 'the uninstaller is run silently');
  const after = smoke.slice(uninstall);
  assert.match(after, /did not remove the application executable/);
  assert.match(after, /Uninstalling removed the user database/);
  assert.match(after, /Uninstalling removed the Bug screenshot attachment/);
});
