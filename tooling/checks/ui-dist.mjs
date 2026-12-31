import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** Built UI artifacts to inspect: the published one while installed and the local one once it exists. */
export function uiDistDirectories(root) {
  const directories = [];
  const published = resolve(root, 'node_modules/@corefoundry-labs/forge-ui/dist');
  if (existsSync(published)) directories.push(published);
  if (existsSync(resolve(root, 'packages/ui'))) {
    const local = resolve(root, 'packages/ui/dist');
    if (!existsSync(local)) throw new Error('Build packages/ui before running the design checks');
    directories.push(local);
  }
  if (!directories.length) throw new Error('No design-system UI artifact found');
  return directories;
}
