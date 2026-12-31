// Single list of design-system package names for every guard (ADR-0005). During the migration the
// published CoreFoundry name and its local replacement are both protected.
export const UI_PACKAGES = ['@corefoundry-labs/forge-ui', '@forge-org/ui'];
export const TOKEN_PACKAGES = ['@corefoundry-labs/forge-tokens', '@forge-org/tokens'];
export const ICON_PACKAGES = ['@corefoundry-labs/forge-icons'];
export const DESIGN_SYSTEM_PACKAGES = [...UI_PACKAGES, ...TOKEN_PACKAGES, ...ICON_PACKAGES];
export const LOCAL_DESIGN_SYSTEM_DIRS = ['packages/ui', 'packages/tokens'];
export const FROZEN_VERSION = '1.3.0';

export const isFrom = (specifier, names) =>
  names.some((name) => specifier === name || specifier.startsWith(`${name}/`));
