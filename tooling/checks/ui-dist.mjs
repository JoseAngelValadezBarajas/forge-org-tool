import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** Built UI artifacts to inspect. */
export function uiDistDirectories(root) {
  const local = resolve(root, 'packages/ui/dist');
  if (!existsSync(local)) throw new Error('Build packages/ui before running the design checks');
  return [local];
}
