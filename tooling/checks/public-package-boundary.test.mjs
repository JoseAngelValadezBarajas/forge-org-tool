import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  REQUIRED_WORKSPACES,
  checkPublicPackageBoundary,
  readManifests,
} from './public-package-boundary.mjs';

const root = resolve(import.meta.dirname, '../..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const rootPackage = JSON.parse(read('package.json'));
const manifests = readManifests(root, rootPackage);
const local = (name) => ({ name, private: true });
const workspaces = REQUIRED_WORKSPACES;
const valid = {
  'packages/api-client': local('@forge-org/api-client'),
  'packages/tokens': local('@forge-org/tokens'),
  'packages/ui': local('@forge-org/ui'),
};

test('the design system is local and no retired package is declared or locked', () => {
  assert.deepEqual(
    checkPublicPackageBoundary(rootPackage, manifests, read('package-lock.json')),
    [],
  );
});

test('a retired package is rejected in a manifest or in the lockfile', () => {
  const name = '@corefoundry-labs/forge-ui';
  const tainted = { ...valid, 'apps/web': { dependencies: { [name]: '1.3.0' } } };
  assert.deepEqual(checkPublicPackageBoundary({ workspaces }, tainted, ''), [
    'apps/web declares a retired package',
  ]);
  assert.deepEqual(checkPublicPackageBoundary({ workspaces }, valid, `"node_modules/${name}"`), [
    'package-lock.json still resolves a retired package',
  ]);
});

test('a missing, unexpected or public workspace is rejected', () => {
  const issues = checkPublicPackageBoundary(
    { workspaces: ['apps/web', 'packages/api-client', 'packages/ui', 'packages/other'] },
    { ...valid, 'packages/ui': { name: '@forge-org/ui', private: false } },
    '',
  );
  assert.deepEqual(issues, [
    'root workspaces must contain packages/tokens',
    '@forge-org/ui must remain private and local',
    'unexpected workspace packages/other',
  ]);
});
