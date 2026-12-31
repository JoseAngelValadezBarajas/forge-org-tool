import { Link } from 'react-router-dom';
import { DialogV2 } from '@corefoundry-labs/forge-ui';
import { SelectV2 } from '@forge-org/ui';
import { ListItemV2 } from '@forge-org/ui';
import { FigmaIcon } from '../../../../design/figmaIcons';
import { ReminderSettings } from '../../../../features/today';
import styles from './SettingsView.module.css';
import { useSettingsView } from './useSettingsView';

type ThemeChoice = 'dark' | 'light' | 'system' | 'high-contrast';

const THEME_LABELS: Record<ThemeChoice, string> = {
  dark: 'Dark',
  light: 'Light',
  system: 'System',
  'high-contrast': 'High contrast',
};

export interface SettingsViewProps {
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
  /** Where the data lives: this device (SQLite) or the user's own Supabase project. */
  storageKind: 'local' | 'cloud';
  storageLabel: string;
  /** Import and export of the active workspace, absent while no workspace exists. */
  transferPath?: string;
}

const chevron = (
  <span className={styles.chevron}>
    <FigmaIcon name="ChevronRight" size={16} />
  </span>
);

/**
 * Settings (Figma 395:1775 Windows, 395:1938 Android): a list of preferences and of data and
 * application entries. Each row says its real value; the choices open in their own view.
 * A view only: the state is in `useSettingsView`.
 */
export function SettingsView({
  theme,
  onThemeChange,
  storageKind,
  storageLabel,
  transferPath,
}: SettingsViewProps) {
  const settings = useSettingsView();
  const reminderValue = !settings.remindersAvailable
    ? 'Not available on this device'
    : settings.reminders.enabled
      ? `Every morning at ${settings.reminders.time}`
      : 'Off';
  const storageValue = storageKind === 'cloud' ? 'Supabase BYOC' : 'Local SQLite';

  return (
    <section
      className={styles.settings}
      aria-labelledby="settings-title"
      data-testid="settings-view"
      data-hc-bridge=""
    >
      <div className={styles.heading}>
        <h1 id="settings-title" className={styles.title}>
          Settings
        </h1>
        <p className={styles.lede}>Your data. Your workspace.</p>
      </div>

      <section className={styles.section} aria-labelledby="settings-preferences">
        <h2 id="settings-preferences" className={styles.sectionTitle}>
          Preferences
        </h2>
        <ul className={styles.list}>
          <ListItemV2
            as="li"
            title="Appearance"
            secondary={`${THEME_LABELS[theme]} · Forge accent`}
            onPress={() => settings.open('appearance')}
            chevron={false}
            end={chevron}
          />
          <ListItemV2
            as="li"
            title="Density"
            secondary="Comfortable · fixed in this version"
            disabled
            chevron={false}
          />
          <ListItemV2
            as="li"
            title="Reminders"
            secondary={reminderValue}
            onPress={settings.remindersAvailable ? () => settings.open('reminders') : undefined}
            disabled={!settings.remindersAvailable}
            chevron={false}
            end={settings.remindersAvailable ? chevron : undefined}
          />
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="settings-data">
        <h2 id="settings-data" className={styles.sectionTitle}>
          Data and application
        </h2>
        <ul className={styles.list}>
          <ListItemV2
            as="li"
            title="Storage"
            secondary={storageValue}
            control={Link}
            controlProps={{ to: '/settings/storage' }}
            chevron={false}
            end={chevron}
          />
          <ListItemV2
            as="li"
            title="Import and export"
            secondary="Export and import the workspace data"
            control={transferPath ? Link : undefined}
            controlProps={transferPath ? { to: transferPath } : undefined}
            disabled={!transferPath}
            chevron={false}
            end={transferPath ? chevron : undefined}
          />
          <ListItemV2
            as="li"
            title="About Forge"
            secondary={`Version ${settings.version}`}
            onPress={() => settings.open('about')}
            chevron={false}
            end={chevron}
          />
        </ul>
        <p className={styles.caption}>
          <span className={styles.desktopOnly}>
            Choose the data provider. Changing provider does not sync your data automatically.
          </span>
          <span className={styles.mobileOnly}>
            {settings.platform === 'android'
              ? 'Android currently uses the cloud provider.'
              : `Currently using the ${storageLabel} provider.`}{' '}
            Changing provider does not sync your data.
          </span>
        </p>
      </section>

      {settings.dialog === 'appearance' && (
        <DialogV2
          open
          onOpenChange={(open) => !open && settings.close()}
          title="Appearance"
          description="El tema se guarda en este dispositivo."
        >
          <label className={styles.field} htmlFor="settings-theme">
            Theme
            <SelectV2
              id="settings-theme"
              size="sm"
              value={theme}
              onChange={(event) => onThemeChange(event.target.value as ThemeChoice)}
            >
              {(Object.keys(THEME_LABELS) as ThemeChoice[]).map((choice) => (
                <option key={choice} value={choice}>
                  {THEME_LABELS[choice]}
                </option>
              ))}
            </SelectV2>
          </label>
        </DialogV2>
      )}

      {settings.dialog === 'reminders' && (
        <DialogV2
          open
          onOpenChange={(open) => !open && settings.close()}
          title="Reminders"
          description="Preferences of this device."
        >
          <ReminderSettings />
        </DialogV2>
      )}

      {settings.dialog === 'about' && (
        <DialogV2 open onOpenChange={(open) => !open && settings.close()} title="About Forge">
          <dl className={styles.about}>
            <dt>Application</dt>
            <dd>Forge</dd>
            <dt>Version</dt>
            <dd data-testid="about-version">{settings.version}</dd>
            <dt>Plataforma</dt>
            <dd>{settings.platformName}</dd>
            <dt>Build</dt>
            <dd>{settings.build}</dd>
            <dt>Storage</dt>
            <dd>{storageValue}</dd>
          </dl>
        </DialogV2>
      )}
    </section>
  );
}
