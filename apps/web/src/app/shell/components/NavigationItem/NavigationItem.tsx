import type { ReactNode } from 'react';
import { Link, useMatch } from 'react-router-dom';
import { NavigationItemV2 } from '@corefoundry-labs/forge-ui';

export interface NavigationItemProps {
  /** Router destination. Without `active`, the item is current when the path matches. */
  to: string;
  label: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  orientation?: 'horizontal' | 'vertical';
  /** Overrides route matching, for destinations that differ by query string. */
  active?: boolean;
  /** Match the path exactly instead of as a prefix. */
  end?: boolean;
  disabled?: boolean;
  title?: string;
  'aria-label'?: string;
  className?: string;
}

/** Router adapter over the CoreFoundry NavigationItemV2: Forge owns routing, CoreFoundry the item. */
export function NavigationItem({
  to,
  label,
  icon,
  trailing,
  orientation = 'horizontal',
  active,
  end = false,
  disabled = false,
  ...rest
}: NavigationItemProps) {
  const path = to.split(/[?#]/)[0] || '/';
  const matched = useMatch({ path, end }) !== null;
  return (
    <NavigationItemV2
      as={Link}
      componentProps={{ to }}
      label={label}
      icon={icon}
      trailing={trailing}
      orientation={orientation}
      active={active ?? matched}
      disabled={disabled}
      {...rest}
    />
  );
}
