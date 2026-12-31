import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { FROZEN_VERSION } from './design-system-packages.mjs';

// Published package -> the local workspace that replaces it (ADR-0005).
export const REPLACEMENTS = {
  '@corefoundry-labs/forge-tokens': 'packages/tokens',
  '@corefoundry-labs/forge-icons': 'packages/ui',
  '@corefoundry-labs/forge-ui': 'packages/ui',
};
export const REQUIRED_WORKSPACES = ['apps/web', 'packages/api-client'];
const LOCAL_NAMES = {
  'packages/api-client': '@forge-org/api-client',
  'packages/ui': '@forge-org/ui',
  'packages/tokens': '@forge-org/tokens',
};

export function readManifests(root, rootPackage, webPackage) {
  const read = (path) =>
    existsSync(resolve(root, path)) ? JSON.parse(readFileSync(resolve(root, path), 'utf8')) : null;
  return Object.fromEntries(
    [
      ...(rootPackage.workspaces ?? []).map((dir) => [dir, read(`${dir}/package.json`)]),
      ...Object.keys(REPLACEMENTS)
        .filter((name) => webPackage.dependencies?.[name])
        .map((name) => [name, read(`node_modules/${name}/package.json`)]),
    ].filter(([, manifest]) => manifest),
  );
}

export function checkPublicPackageBoundary(rootPackage, webPackage, manifests) {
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
  for (const [name, dir] of Object.entries(REPLACEMENTS)) {
    const version = webPackage.dependencies?.[name];
    if (!version) {
      if (!workspaces.includes(dir)) issues.push(`${name} was removed without ${dir}`);
      continue;
    }
    if (version !== FROZEN_VERSION)
      issues.push(`${name} is frozen at ${FROZEN_VERSION}, found ${version}`);
    const manifest = manifests[name];
    if (manifest?.version !== FROZEN_VERSION || manifest.private === true)
      issues.push(`${name} must be the published ${FROZEN_VERSION} artifact`);
  }
  return issues;
}
