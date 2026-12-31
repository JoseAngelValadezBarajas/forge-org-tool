import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { sourceFiles, uiBindings } from './forge-v2-usage.mjs';

const root = path.resolve(import.meta.dirname, '../..');
// Every name the local package exports has moved (ADR-0005) and must not come from CoreFoundry again.
const moved = new Set(
  [
    ...fs
      .readFileSync(path.join(root, 'packages/ui/src/index.ts'), 'utf8')
      .matchAll(/export (?:type )?\{([^}]*)\} from/g),
  ]
    .flatMap((match) => match[1].split(','))
    .map((name) => name.trim())
    .filter(Boolean),
);
const published = /^@corefoundry-labs\/forge-(ui|icons|tokens)(\/|$)/;
const offences = (file, source) =>
  uiBindings(source, file)
    .filter(({ name, from }) => published.test(from) && moved.has(name))
    .map(({ name }) => `${file}: ${name} moved to @forge-org/ui`);

test('production source takes moved components from @forge-org/ui', () => {
  assert.ok(moved.has('ButtonV2') && moved.has('ThemeScope') && moved.has('useSystemTheme'));
  const files = [
    ...sourceFiles(path.join(root, 'apps/web/src')),
    path.join(root, 'apps/web/e2e/baseline/harness/components.ts'),
  ];
  assert.deepEqual(
    files.flatMap((file) => offences(file, fs.readFileSync(file, 'utf8'))),
    [],
  );
});

test('the guard rejects a moved name taken from the published package', () => {
  assert.deepEqual(
    offences('a.tsx', "import { ButtonV2, Popover } from '@corefoundry-labs/forge-ui';"),
    ['a.tsx: ButtonV2 moved to @forge-org/ui'],
  );
});
