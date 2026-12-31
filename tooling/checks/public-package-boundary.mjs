import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const REQUIRED_WORKSPACES = [
  'apps/web',
  'packages/api-client',
  'packages/tokens',
  'packages/ui',
];
const LOCAL_NAMES = {
  'packages/api-client': '@forge-org/api-client',
  'packages/tokens': '@forge-org/tokens',
  'packages/ui': '@forge-org/ui',
};
/** The published design system was internalized (ADR-0005) and must not come back. */
const RETIRED = /@corefoundry-labs\//;

export function readManifests(root, rootPackage) {
  const read = (path) =>
    existsSync(resolve(root, path)) ? JSON.parse(readFileSync(resolve(root, path), 'utf8')) : null;
  return Object.fromEntries(
    ['.', ...(rootPackage.workspaces ?? [])]
      .map((dir) => [dir, read(`${dir}/package.json`)])
      .filter(([, manifest]) => manifest),
  );
}

export function checkPublicPackageBoundary(rootPackage, manifests, lockfile) {
  const issues = [];
  const workspaces = rootPackage.workspaces ?? [];
  for (const dir of REQUIRED_WORKSPACES)
    if (!workspaces.includes(dir)) issues.push(`root workspaces must contain ${dir}`);
  for (const dir of workspaces) {
    if (dir === 'apps/web') continue;
    if (!LOCAL_NAMES[dir]) issues.push(`unexpected workspace ${dir}`);
    else if (manifests[dir]?.name !== LOCAL_NAMES[dir] || manifests[dir].private !== true)
      issues.push(`${LOCAL_NAMES[dir]} must remain private and local`);
  }
  for (const [dir, manifest] of Object.entries(manifests))
    if (RETIRED.test(JSON.stringify(manifest))) issues.push(`${dir} declares a retired package`);
  if (RETIRED.test(lockfile)) issues.push('package-lock.json still resolves a retired package');
  return issues;
}
