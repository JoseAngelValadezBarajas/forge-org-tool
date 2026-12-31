// Single list of design-system package names for every guard (ADR-0005). The retired CoreFoundry
// names stay listed so that an import of one is still recognized and rejected.
export const UI_PACKAGES = ['@corefoundry-labs/forge-ui', '@forge-org/ui'];
export const TOKEN_PACKAGES = ['@corefoundry-labs/forge-tokens', '@forge-org/tokens'];
export const ICON_PACKAGES = ['@corefoundry-labs/forge-icons'];
export const DESIGN_SYSTEM_PACKAGES = [...UI_PACKAGES, ...TOKEN_PACKAGES, ...ICON_PACKAGES];
export const LOCAL_DESIGN_SYSTEM_DIRS = ['packages/ui', 'packages/tokens'];

export const isFrom = (specifier, names) =>
  names.some((name) => specifier === name || specifier.startsWith(`${name}/`));
