import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, relative, dirname, join, sep, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DESIGN_SYSTEM_PACKAGES,
  LOCAL_DESIGN_SYSTEM_DIRS,
  UI_PACKAGES,
  isFrom,
} from './design-system-packages.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory()
      ? walk(join(dir, f.name))
      : /\.(ts|tsx)$/.test(f.name)
        ? [join(dir, f.name)]
        : [],
  );
const rel = (p) => relative(root, p).split(sep).join('/');
const contained = (child, parent) => child === parent || child.startsWith(`${parent}/`);
const imports = (src) =>
  [...src.matchAll(/(?:\bfrom\s*|\bimport\s*|\bexport\s*from\s*)['"]([^'"]+)['"]/g)].map(
    (m) => m[1],
  );

export function issuesFor(filename, source) {
  const from = rel(resolve(root, filename));
  const issues = [];
  for (const target of imports(source)) {
    if (
      [...DESIGN_SYSTEM_PACKAGES, '@forge-org/api-client'].some((name) =>
        target.startsWith(`${name}/src/`),
      )
    ) {
      issues.push(`${from}: do not deep-import package internals: ${target}`);
    }
    if (
      contained(from, 'packages/api-client') &&
      (isFrom(target, UI_PACKAGES) || target.includes('/features/'))
    ) {
      issues.push(`${from}: API transport must not import UI/features: ${target}`);
    }
    const designSystem = LOCAL_DESIGN_SYSTEM_DIRS.find((dir) => contained(from, dir));
    if (
      designSystem &&
      (isFrom(target, ['@forge-org/api-client', 'react-router', 'react-router-dom']) ||
        target.startsWith('@tauri-apps/'))
    )
      issues.push(`${from}: shared UI must not import application dependencies: ${target}`);
    if (target.startsWith('.')) {
      const destination = rel(resolve(root, dirname(from), target));
      if (designSystem && !contained(destination, designSystem))
        issues.push(`${from}: shared UI source crossed package boundary: ${target}`);
      if (!designSystem && LOCAL_DESIGN_SYSTEM_DIRS.some((dir) => contained(destination, dir)))
        issues.push(`${from}: import shared UI by package name, not by path: ${target}`);
      if (contained(from, 'packages/api-client') && !contained(destination, 'packages/api-client'))
        issues.push(`${from}: API client source crossed package boundary: ${target}`);
      if (contained(from, 'apps/web/src/features')) {
        const current = from.match(/^apps\/web\/src\/features\/([^/]+)/)?.[1];
        const targetFeature = destination.match(/^apps\/web\/src\/features\/([^/]+)/)?.[1];
        if (
          current &&
          targetFeature &&
          current !== targetFeature &&
          basename(destination) !== 'index'
        )
          issues.push(`${from}: cross-feature imports must use public index: ${target}`);
      }
    }
  }
  return issues;
}

export function checkRepo() {
  const dirs = [
    'packages/api-client/src',
    'apps/web/src',
    ...LOCAL_DESIGN_SYSTEM_DIRS.map((dir) => `${dir}/src`),
  ].filter((dir) => existsSync(resolve(root, dir)));
  return dirs.flatMap((dir) =>
    walk(resolve(root, dir)).flatMap((file) => issuesFor(rel(file), readFileSync(file, 'utf8'))),
  );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = checkRepo();
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('Architecture import boundaries: PASS');
}
