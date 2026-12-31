import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { sourceFiles, uiBindings } from './forge-v2-usage.mjs';

const web = path.resolve(import.meta.dirname, '../../apps/web');
const read = (file) => fs.readFileSync(path.join(web, file), 'utf8');
// Types and hooks render nothing.
const invisible = new Set([
  'useSystemTheme',
  'SystemTheme',
  'BreadcrumbItem',
  'DropdownMenuV2Item',
]);
// Local icons carry no states of their own; the application screenshots are their reference.
const icons = new Set(
  fs.readdirSync(path.resolve(import.meta.dirname, '../../packages/ui/src/icons')),
);
const names = (source) =>
  [...source.matchAll(/(?:export|import)\s*\{([^}]*)\}/g)]
    .flatMap((match) => match[1].split(','))
    .map((name) => name.trim())
    .filter(Boolean);

test('every UI component the app uses has a visual specimen', () => {
  const used = new Set(
    sourceFiles(path.join(web, 'src')).flatMap((file) =>
      uiBindings(fs.readFileSync(file, 'utf8'), file).map((binding) => binding.name),
    ),
  );
  const exported = names(read('e2e/baseline/harness/components.ts'));
  const rendered =
    read('e2e/baseline/harness/specimens.tsx') + read('e2e/baseline/harness/main.tsx');
  const missing = [...used].filter(
    (name) =>
      !invisible.has(name) &&
      !icons.has(name) &&
      !(exported.includes(name) && rendered.includes(`<${name}`)),
  );
  assert.deepEqual(missing, []);
});

test('the harness loads the same global stylesheets as the application', () => {
  const styles = (source) =>
    [...source.matchAll(/^import '([^']+\.css)';/gm)].map((match) =>
      match[1].replace(/^(\.\.\/)+src\/|^\.\//, ''),
    );
  assert.deepEqual(styles(read('e2e/baseline/harness/main.tsx')), styles(read('src/main.tsx')));
});
