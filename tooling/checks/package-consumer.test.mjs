import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { FROZEN_VERSION } from './design-system-packages.mjs';

const root = resolve(import.meta.dirname, '../..');
const webPackage = JSON.parse(readFileSync(resolve(root, 'apps/web/package.json'), 'utf8'));
const packages = [
  ['@corefoundry-labs/forge-tokens', ['dist/tokens.css', 'dist/tokens.json']],
  ['@corefoundry-labs/forge-icons', ['dist/index.js', 'dist/index.d.ts']],
  ['@corefoundry-labs/forge-ui', ['dist/index.js', 'dist/index.d.ts', 'dist/styles.css']],
];

test('frontend installs the published visual artifacts it still depends on', () => {
  for (const [name, files] of packages) {
    // A removed dependency is covered by public-package-boundary.test.mjs.
    if (!webPackage.dependencies[name]) continue;
    const packagePath = resolve(root, 'node_modules', ...name.split('/'));
    const manifest = JSON.parse(readFileSync(resolve(packagePath, 'package.json'), 'utf8'));
    assert.equal(manifest.name, name);
    assert.equal(manifest.version, FROZEN_VERSION);
    for (const file of files)
      assert.equal(existsSync(resolve(packagePath, file)), true, `${name}/${file}`);
  }
});

test('api-client remains local and private', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(root, 'packages/api-client/package.json'), 'utf8'),
  );
  assert.equal(manifest.name, '@forge-org/api-client');
  assert.equal(manifest.private, true);
  assert.equal(existsSync(resolve(root, 'node_modules/@forge-org/api-client')), true);
});
