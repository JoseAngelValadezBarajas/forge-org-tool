import { Link } from 'react-router-dom';
import { DialogV2, ListItemV2, SelectV2 } from '@corefoundry-labs/forge-ui';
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
    ? 'No disponibles en este dispositivo'
    : settings.reminders.enabled
      ? `Cada mañana a las ${settings.reminders.time}`
      : 'Desactivados';
  const storageValue = storageKind === 'cloud' ? 'Supabase BYOC' : 'SQLite local';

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
        <p className={styles.lede}>Tus datos. Tu espacio de trabajo.</p>
      </div>

      <section className={styles.section} aria-labelledby="settings-preferences">
        <h2 id="settings-preferences" className={styles.sectionTitle}>
          Preferencias
        </h2>
        <ul className={styles.list}>
          <ListItemV2
            as="li"
            title="Apariencia"
            secondary={`${THEME_LABELS[theme]} · Acento Forge`}
            onPress={() => settings.open('appearance')}
            chevron={false}
            end={chevron}
          />
          <ListItemV2
            as="li"
            title="Densidad"
            secondary="Comfortable · fija en esta versión"
            disabled
            chevron={false}
          />
          <ListItemV2
            as="li"
            title="Recordatorios"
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
          Datos y aplicación
        </h2>
        <ul className={styles.list}>
          <ListItemV2
            as="li"
            title="Almacenamiento"
            secondary={storageValue}
            control={Link}
            controlProps={{ to: '/settings/storage' }}
            chevron={false}
            end={chevron}
          />
          <ListItemV2
            as="li"
            title="Importar y exportar"
            secondary="Exporta e importa los datos del workspace"
            control={transferPath ? Link : undefined}
            controlProps={transferPath ? { to: transferPath } : undefined}
            disabled={!transferPath}
            chevron={false}
            end={transferPath ? chevron : undefined}
          />
          <ListItemV2
            as="li"
            title="Acerca de Forge"
            secondary={`Versión ${settings.version}`}
            onPress={() => settings.open('about')}
            chevron={false}
            end={chevron}
          />
        </ul>
        <p className={styles.caption}>
          <span className={styles.desktopOnly}>
            Elige el proveedor de datos. Cambiar de proveedor no sincroniza automáticamente tus
            datos.
          </span>
          <span className={styles.mobileOnly}>
            {settings.platform === 'android'
              ? 'Android usa el proveedor cloud actualmente.'
              : `Usando el proveedor ${storageLabel} actualmente.`}{' '}
            Cambiar de proveedor no sincroniza tus datos.
          </span>
        </p>
      </section>

      {settings.dialog === 'appearance' && (
        <DialogV2
          open
          onOpenChange={(open) => !open && settings.close()}
          title="Apariencia"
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
          title="Recordatorios"
          description="Preferencias de este dispositivo."
        >
          <ReminderSettings />
        </DialogV2>
      )}

      {settings.dialog === 'about' && (
        <DialogV2 open onOpenChange={(open) => !open && settings.close()} title="Acerca de Forge">
          <dl className={styles.about}>
            <dt>Aplicación</dt>
            <dd>Forge</dd>
            <dt>Versión</dt>
            <dd data-testid="about-version">{settings.version}</dd>
            <dt>Plataforma</dt>
            <dd>{settings.platformName}</dd>
            <dt>Compilación</dt>
            <dd>{settings.build}</dd>
            <dt>Almacenamiento</dt>
            <dd>{storageValue}</dd>
          </dl>
        </DialogV2>
      )}
    </section>
  );
}
