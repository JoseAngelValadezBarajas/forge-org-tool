import { useEffect, useRef, type ReactNode } from 'react';
import { NavigationItem } from '../NavigationItem';
import { useFiveDestinationsFit, useKeyboardOpen } from '../../useAdaptiveNavigation';
import {
  BOTTOM_DESTINATIONS,
  BOTTOM_DESTINATIONS_COMPACT,
  DESTINATIONS,
  activeBottomDestination,
  type DestinationId,
} from '../../destinations';
import styles from './BottomNavigation.module.css';

export interface BottomNavigationProps {
  active: DestinationId;
  icons: Record<string, ReactNode>;
  /** Reports which layout is shown, so More can list what the bar leaves out. */
  onCompactChange?: (compact: boolean) => void;
}

export function BottomNavigation({ active, icons, onCompactChange }: BottomNavigationProps) {
  const ref = useRef<HTMLElement>(null);
  const keyboardOpen = useKeyboardOpen();
  const fits = useFiveDestinationsFit(
    ref,
    BOTTOM_DESTINATIONS.map((id) => DESTINATIONS[id].label),
  );
  const visible = fits ? BOTTOM_DESTINATIONS : BOTTOM_DESTINATIONS_COMPACT;
  const current = activeBottomDestination(active, visible);
  useEffect(() => {
    onCompactChange?.(!fits);
  }, [fits, onCompactChange]);

  return (
    <nav
      ref={ref}
      className={styles.bar}
      aria-label="Mobile navigation"
      data-testid="bottom-navigation"
      data-destinations={visible.length}
      data-keyboard-open={keyboardOpen}
      style={{ ['--bottom-nav-count' as string]: visible.length }}
    >
      {visible.map((id) => (
        <NavigationItem
          key={id}
          orientation="vertical"
          to={DESTINATIONS[id].path ?? '/'}
          label={DESTINATIONS[id].label}
          icon={icons[id]}
          active={current === id}
        />
      ))}
    </nav>
  );
}
