import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The token package the application really loads: the one `main.tsx` imports `tokens.css` from. */
export function tokenDistDirectory(root) {
  const entry = readFileSync(resolve(root, 'apps/web/src/main.tsx'), 'utf8');
  if (entry.includes("'@forge-org/tokens/tokens.css'"))
    return resolve(root, 'packages/tokens/dist');
  if (entry.includes("'@corefoundry-labs/forge-tokens/tokens.css'"))
    return resolve(root, 'node_modules/@corefoundry-labs/forge-tokens/dist');
  throw new Error('apps/web/src/main.tsx must load tokens.css from a design-system token package');
}
