import { SwitchV2, TextInputV2 } from '@corefoundry-labs/forge-ui';
import { ButtonV2 } from '@forge-org/ui';
import styles from './ReminderSettings.module.css';
import { useReminderSettings } from './useReminderSettings';

/** Settings section: a daily digest of what is due, off until the user turns it on. */
export function ReminderSettings() {
  const { available, delivery, preferences, message, setEnabled, setTime, sendTest } =
    useReminderSettings();
  if (!available) return null;

  return (
    <section className={styles.section} aria-labelledby="reminders-title">
      <h2 id="reminders-title" className={styles.heading}>
        Reminders
      </h2>
      <div className={styles.row}>
        <SwitchV2
          checked={preferences.enabled}
          onChange={(event) => void setEnabled(event.target.checked)}
        >
          Remind me each morning
        </SwitchV2>
        {preferences.enabled && (
          <>
            <TextInputV2
              size="sm"
              type="time"
              className={styles.time}
              aria-label="Reminder time"
              value={preferences.time}
              onChange={(event) => setTime(event.target.value)}
            />
            <ButtonV2 variant="ghost" size="sm" onClick={() => void sendTest()}>
              Send a test
            </ButtonV2>
          </>
        )}
        {preferences.enabled && delivery === 'scheduled' && (
          <span className={styles.message}>
            Android shows it at about this time, even with the app closed. It cannot include counts,
            because the phone shows it without opening FORGE.
          </span>
        )}
        {message && (
          <span className={styles.message} role="status">
            {message}
          </span>
        )}
      </div>
    </section>
  );
}
