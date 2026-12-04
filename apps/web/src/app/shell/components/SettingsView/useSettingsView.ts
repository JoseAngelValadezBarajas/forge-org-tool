import { useEffect, useState } from 'react';
import {
  loadReminderPreferences,
  REMINDERS_CHANGED_EVENT,
  type ReminderPreferences,
} from '../../../../features/today';
import { notificationsAvailable } from '../../../../platform/nativeNotifications';
import { getForgeRuntimePlatform } from '../../../../runtimePlatform';

export type SettingsDialog = 'appearance' | 'reminders' | 'about' | null;

const PLATFORM_NAMES = { desktop: 'Windows', android: 'Android', browser: 'Navegador' } as const;

/** State behind the Settings list: which secondary view is open and the real values of the rows. */
export function useSettingsView() {
  const [dialog, setDialog] = useState<SettingsDialog>(null);
  const [reminders, setReminders] = useState<ReminderPreferences>(loadReminderPreferences);

  // The reminders dialog saves through its own hook; the row reads the saved value again.
  useEffect(() => {
    const reload = () => setReminders(loadReminderPreferences());
    window.addEventListener(REMINDERS_CHANGED_EVENT, reload);
    return () => window.removeEventListener(REMINDERS_CHANGED_EVENT, reload);
  }, []);

  const platform = getForgeRuntimePlatform();
  return {
    dialog,
    open: setDialog,
    close: () => {
      setDialog(null);
      setReminders(loadReminderPreferences());
    },
    reminders,
    remindersAvailable: notificationsAvailable(),
    platform,
    platformName: PLATFORM_NAMES[platform],
    version: __FORGE_VERSION__,
    build: import.meta.env.MODE,
  };
}
