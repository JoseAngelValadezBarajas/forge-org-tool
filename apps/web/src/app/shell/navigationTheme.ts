import type { Theme } from '@corefoundry-labs/forge-tokens/theme-v2';

/**
 * Selection colour for the shell navigation, expressed through the public Theme Engine V2.
 *
 * The Forge preset resolves `primaryContainer` to a saturated brown in dark mode, which fills the
 * whole active item. The design (Figma `390:23`, variables `forge/surface-selected`,
 * `forge/accent`, `forge/text`, `forge/text-muted`) uses a subtle copper tint with a copper label.
 * A nested `ThemeScope` around the navigation overrides only these roles, so `NavigationItemV2` and
 * `ListItemV2` stay the CoreFoundry components. The values live here and nowhere else; the unit
 * test asserts the result still passes `validateTheme`. The muted label colour of inactive items is
 * not a role override: `#9ea5ad` as `onSurfaceVariant` fails `validateTheme` (3.76:1 on
 * `surfaceVariant`), so inactive items use the V1 token `--forge-text-muted` instead. Light and high contrast keep the engine's
 * own roles because they already pass the contrast certification.
 */
export const NAVIGATION_ROLES_DARK = {
  primaryContainer: '#30261e',
  onPrimaryContainer: '#d8874d',
  onSurface: '#f5f3ee',
} as const;

export function navigationTheme(theme: Theme): Theme {
  if (theme.mode !== 'dark') return theme;
  return { ...theme, roles: { ...theme.roles, ...NAVIGATION_ROLES_DARK } };
}
