import { describe, expect, it } from 'vitest';
import { createTheme, presets, validateTheme } from '@corefoundry-labs/forge-tokens/theme-v2';
import { NAVIGATION_ROLES_DARK, navigationTheme } from './navigationTheme';

describe('navigationTheme', () => {
  it('overrides only the selection roles in dark mode and stays a valid theme', () => {
    const base = createTheme({ ...presets.forge, mode: 'dark' });
    const nav = navigationTheme(base);
    expect(nav.roles.primaryContainer).toBe(NAVIGATION_ROLES_DARK.primaryContainer);
    expect(nav.roles.primary).toBe(base.roles.primary);
    const result = validateTheme(nav);
    expect(result.valid, JSON.stringify(result)).toBe(true);
  });

  it.each(['light', 'high-contrast'] as const)('keeps the engine roles in %s', (mode) => {
    const base = createTheme({ ...presets.forge, mode });
    expect(navigationTheme(base)).toBe(base);
  });
});
