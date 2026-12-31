import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '../..');

test('the design-system packages build the artifacts the application imports', () => {
  for (const file of [
    'tokens/dist/tokens.css',
    'tokens/dist/tokens.json',
    'tokens/dist/theme-v2/index.js',
    'tokens/dist/theme-v2/tokens.css',
    'ui/dist/index.js',
    'ui/dist/index.d.ts',
  ])
    assert.equal(existsSync(resolve(root, 'packages', file)), true, file);
});

test('api-client remains local and private', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(root, 'packages/api-client/package.json'), 'utf8'),
  );
  assert.equal(manifest.name, '@forge-org/api-client');
  assert.equal(manifest.private, true);
  assert.equal(existsSync(resolve(root, 'node_modules/@forge-org/api-client')), true);
});
