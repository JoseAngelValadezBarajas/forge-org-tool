import { Link } from 'react-router-dom';
import { ListItemV2, SelectV2 } from '@corefoundry-labs/forge-ui';
import { DESTINATIONS, moreDestinations, type DestinationId } from '../../destinations';
import styles from './MoreView.module.css';

type ThemeChoice = 'dark' | 'light' | 'system' | 'high-contrast';

export interface MoreViewProps {
  /** What the bottom bar shows; the rest of the secondary destinations are listed here. */
  visibleInBar: DestinationId[];
  workspaceName: string;
  /** Workspace settings route, absent while no workspace exists. */
  settingsPath?: string;
  storageLabel: string;
  storageDetail: string;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
}

/** Secondary navigation: the destinations the bottom bar leaves out, settings and storage. */
export function MoreView({
  visibleInBar,
  workspaceName,
  settingsPath,
  storageLabel,
  storageDetail,
  theme,
  onThemeChange,
}: MoreViewProps) {
  return (
    <section className={styles.more} aria-labelledby="more-title" data-testid="more-view">
      <div>
        <h1 id="more-title" className={styles.title}>
          More
        </h1>
        <p className={styles.lede}>{workspaceName}</p>
      </div>
      <section className={styles.section} aria-labelledby="more-workspace">
        <h2 id="more-workspace" className={styles.sectionTitle}>
          Workspace
        </h2>
        <ul className={styles.list}>
          {moreDestinations(visibleInBar).map((id) => {
            const destination = DESTINATIONS[id];
            return (
              <ListItemV2
                key={id}
                as="li"
                title={destination.label}
                secondary={destination.note}
                control={destination.path ? Link : undefined}
                controlProps={destination.path ? { to: destination.path } : undefined}
                disabled={!destination.path}
              />
            );
          })}
          <ListItemV2
            as="li"
            title="Settings"
            secondary="Workspace details, tags and members"
            control={settingsPath ? Link : undefined}
            controlProps={settingsPath ? { to: settingsPath } : undefined}
            disabled={!settingsPath}
          />
          <ListItemV2
            as="li"
            title="Workspaces"
            secondary="Create, rename and archive"
            control={Link}
            controlProps={{ to: '/workspaces/manage' }}
          />
        </ul>
      </section>
      <section className={styles.section} aria-labelledby="more-storage">
        <h2 id="more-storage" className={styles.sectionTitle}>
          Storage
        </h2>
        <ul className={styles.list}>
          <ListItemV2
            as="li"
            title={storageLabel}
            secondary={storageDetail}
            control={Link}
            controlProps={{ to: '/settings/storage' }}
          />
        </ul>
      </section>
      <section className={styles.section} aria-labelledby="more-appearance">
        <h2 id="more-appearance" className={styles.sectionTitle}>
          Appearance
        </h2>
        <div className={styles.appearance}>
          <label htmlFor="more-theme">Theme</label>
          <SelectV2
            id="more-theme"
            size="sm"
            value={theme}
            onChange={(event) => onThemeChange(event.target.value as ThemeChoice)}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
            <option value="high-contrast">High contrast</option>
          </SelectV2>
        </div>
      </section>
    </section>
  );
}
