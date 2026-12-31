import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  REPLACEMENTS,
  REQUIRED_WORKSPACES,
  checkPublicPackageBoundary,
  readManifests,
} from './public-package-boundary.mjs';

const root = resolve(import.meta.dirname, '../..');
const read = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const rootPackage = read('package.json');
const webPackage = read('apps/web/package.json');
const manifests = readManifests(root, rootPackage, webPackage);
const local = (name) => ({ name, private: true });

test('every design-system dependency is frozen or replaced by a private workspace', () => {
  assert.deepEqual(checkPublicPackageBoundary(rootPackage, webPackage, manifests), []);
});

test('the finished migration is accepted', () => {
  const workspaces = ['apps/web', 'packages/api-client', 'packages/ui', 'packages/tokens'];
  const migrated = {
    'packages/api-client': local('@forge-org/api-client'),
    'packages/ui': local('@forge-org/ui'),
    'packages/tokens': local('@forge-org/tokens'),
  };
  assert.deepEqual(checkPublicPackageBoundary({ workspaces }, { dependencies: {} }, migrated), []);
});

test('the guard rejects an upgrade, a silent removal and a publishable replacement', () => {
  const [name] = Object.keys(REPLACEMENTS);
  const upgraded = { dependencies: { ...webPackage.dependencies, [name]: '1.4.0' } };
  assert.match(
    checkPublicPackageBoundary(rootPackage, upgraded, manifests).join(),
    /frozen at 1\.3\.0/,
  );
  assert.equal(
    checkPublicPackageBoundary({ workspaces: REQUIRED_WORKSPACES }, { dependencies: {} }, manifests)
      .length,
    Object.keys(REPLACEMENTS).length,
  );
  const publishable = checkPublicPackageBoundary(
    { workspaces: [...rootPackage.workspaces, 'packages/ui'] },
    webPackage,
    { ...manifests, 'packages/ui': { name: '@forge-org/ui' } },
  );
  assert.match(publishable.join(), /must remain private/);
});
