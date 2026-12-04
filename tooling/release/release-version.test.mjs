import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { assertReleaseMetadata, readReleaseMetadata, releaseKind } from './release-version.mjs';

const repoRoot = path.resolve(import.meta.dirname, '../..');

test('reads the Forge 0.2.0 candidate version contract from all manifests', () => {
  const metadata = readReleaseMetadata(repoRoot);

  assert.deepEqual(metadata, {
    packageVersion: '0.2.0',
    packageLockVersion: '0.2.0',
    tauriVersion: '0.2.0',
    cargoVersion: '0.2.0',
    cargoLockVersion: '0.2.0',
    webVersion: '0.2.0',
    apiClientVersion: '0.2.0',
    apiProjectVersion: '0.2.0',
    apiAppVersion: '0.2.0',
  });
  assert.doesNotThrow(() =>
    assertReleaseMetadata(repoRoot, { version: '0.2.0', tag: 'v0.2.0-preview.1' }),
  );
});

test('admits the stable tag and the preview tag of the manifest version, nothing else', () => {
  for (const tag of ['v0.2.0', 'v0.2.0-preview.1', 'v0.2.0-preview.12']) {
    assert.doesNotThrow(() => assertReleaseMetadata(repoRoot, { version: '0.2.0', tag }), tag);
  }
  for (const tag of [
    '',
    '0.2.0',
    'v0.2.1',
    'v0.2',
    'v0.2.0-preview.0',
    'v0.2.0-preview.01',
    'v0.2.0-rc.1',
    'v0.2.0-preview',
    'v0.2.0.1',
    'v0.2.0-preview.1-x',
    ' v0.2.0',
    'refs/tags/v0.2.0',
  ]) {
    assert.throws(() => assertReleaseMetadata(repoRoot, { version: '0.2.0', tag }), /tag=/, tag);
  }
});

test('classifies tags as stable, preview or invalid', () => {
  assert.equal(releaseKind('v0.2.0'), 'stable');
  assert.equal(releaseKind('v0.2.0-preview.1'), 'preview');
  assert.equal(releaseKind('v0.2.0-preview.0'), 'invalid');
  assert.equal(releaseKind('v0.2.0-rc.1'), 'invalid');
  assert.equal(releaseKind(''), 'invalid');
});

test('rejects a mismatched version or release tag', () => {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-release-version-'));
  fs.mkdirSync(path.join(fixtureRoot, 'apps/desktop/src-tauri'), { recursive: true });
  fs.writeFileSync(path.join(fixtureRoot, 'package.json'), '{"version":"0.1.2"}\n');
  fs.writeFileSync(
    path.join(fixtureRoot, 'package-lock.json'),
    '{"name":"forge-org-tool","version":"0.1.2","lockfileVersion":3,"packages":{"":{"version":"0.1.2"}}}\n',
  );
  fs.writeFileSync(
    path.join(fixtureRoot, 'apps/desktop/src-tauri/tauri.conf.json'),
    '{"version":"0.1.2"}\n',
  );
  fs.writeFileSync(
    path.join(fixtureRoot, 'apps/desktop/src-tauri/Cargo.toml'),
    '[package]\nname = "forge-org-desktop"\nversion = "0.1.2"\n',
  );
  fs.writeFileSync(
    path.join(fixtureRoot, 'apps/desktop/src-tauri/Cargo.lock'),
    'version = 4\n\n[[package]]\nname = "forge-org-desktop"\nversion = "0.1.2"\n',
  );

  fs.mkdirSync(path.join(fixtureRoot, 'apps/web'), { recursive: true });
  fs.mkdirSync(path.join(fixtureRoot, 'packages/api-client'), { recursive: true });
  fs.mkdirSync(path.join(fixtureRoot, 'apps/api/src/forge_org'), { recursive: true });
  fs.writeFileSync(path.join(fixtureRoot, 'apps/web/package.json'), '{"version":"0.2.0"}\n');
  fs.writeFileSync(
    path.join(fixtureRoot, 'packages/api-client/package.json'),
    '{"version":"0.2.0"}\n',
  );
  fs.writeFileSync(
    path.join(fixtureRoot, 'apps/api/pyproject.toml'),
    '[project]\nname = "x"\nversion = "0.2.0"\n',
  );
  fs.writeFileSync(
    path.join(fixtureRoot, 'apps/api/src/forge_org/main.py'),
    "app = FastAPI(title='x', version='0.2.0')\n",
  );
  assert.throws(
    () => assertReleaseMetadata(fixtureRoot, { version: '0.2.0', tag: 'v0.2.0-preview.2' }),
    /version|tag/i,
  );
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});
