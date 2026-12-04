import { Link } from 'react-router-dom';
import { ListItemV2, SelectV2 } from '@corefoundry-labs/forge-ui';
import { ReminderSettings } from '../../../../features/today';
import styles from './SettingsView.module.css';

type ThemeChoice = 'dark' | 'light' | 'system' | 'high-contrast';

export interface SettingsViewProps {
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
  workspaceName: string;
  /** Workspace settings route, absent while no workspace exists. */
  workspaceSettingsPath?: string;
  storageLabel: string;
  storageDetail: string;
}

/**
 * Settings: the places the Today and header controls moved to (appearance, reminders) and the
 * entries to workspace, workspace management and storage settings.
 */
export function SettingsView({
  theme,
  onThemeChange,
  workspaceName,
  workspaceSettingsPath,
  storageLabel,
  storageDetail,
}: SettingsViewProps) {
  return (
    <section
      className={styles.settings}
      aria-labelledby="settings-title"
      data-testid="settings-view"
      data-hc-bridge=""
    >
      <div>
        <h1 id="settings-title" className={styles.title}>
          Settings
        </h1>
        <p className={styles.lede}>Theme, data and reminders.</p>
      </div>

      <section className={styles.section} aria-labelledby="settings-appearance">
        <h2 id="settings-appearance" className={styles.sectionTitle}>
          Appearance
        </h2>
        <div className={styles.row}>
          <label htmlFor="settings-theme">Theme</label>
          <SelectV2
            id="settings-theme"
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

      <ReminderSettings />

      <section className={styles.section} aria-labelledby="settings-workspace">
        <h2 id="settings-workspace" className={styles.sectionTitle}>
          Workspace
        </h2>
        <ul className={styles.list}>
          <ListItemV2
            as="li"
            title="Workspace settings"
            secondary={`${workspaceName}: details, tags and members`}
            control={workspaceSettingsPath ? Link : undefined}
            controlProps={workspaceSettingsPath ? { to: workspaceSettingsPath } : undefined}
            disabled={!workspaceSettingsPath}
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

      <section className={styles.section} aria-labelledby="settings-storage">
        <h2 id="settings-storage" className={styles.sectionTitle}>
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
    </section>
  );
}
