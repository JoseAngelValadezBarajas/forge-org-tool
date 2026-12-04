import { useEffect, useRef, type ReactNode } from 'react';
import { NavigationItem } from '../NavigationItem';
import { useBottomDestinations, useKeyboardOpen } from '../../useAdaptiveNavigation';
import { DESTINATIONS, activeBottomDestination, type DestinationId } from '../../destinations';
import { NavigationThemeScope } from '../NavigationThemeScope';
import styles from './BottomNavigation.module.css';

export interface BottomNavigationProps {
  active: DestinationId;
  icons: Record<string, ReactNode>;
  /** Reports which destinations the bar shows, so More can list what it leaves out. */
  onVisibleChange?: (visible: DestinationId[]) => void;
}

export function BottomNavigation({ active, icons, onVisibleChange }: BottomNavigationProps) {
  const ref = useRef<HTMLElement>(null);
  const keyboardOpen = useKeyboardOpen();
  const visible = useBottomDestinations(ref);
  const current = activeBottomDestination(active, visible);
  useEffect(() => {
    onVisibleChange?.(visible);
  }, [visible, onVisibleChange]);

  return (
    <NavigationThemeScope>
      <nav
        ref={ref}
        className={styles.bar}
        aria-label="Mobile navigation"
        data-testid="bottom-navigation"
        data-hc-bridge=""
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
    </NavigationThemeScope>
  );
}
