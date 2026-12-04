import { useMemo, type ReactNode } from 'react';
import { ThemeScope } from '@corefoundry-labs/forge-ui';
import { useTheme } from '../../../theme';
import { navigationTheme } from '../../navigationTheme';

/** Scopes the navigation selection roles (see `navigationTheme.ts`); it adds no box of its own. */
export function NavigationThemeScope({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { forgeTheme } = useTheme();
  const theme = useMemo(() => navigationTheme(forgeTheme), [forgeTheme]);
  return (
    <ThemeScope theme={theme} className={className} style={{ display: 'contents' }}>
      {children}
    </ThemeScope>
  );
}
