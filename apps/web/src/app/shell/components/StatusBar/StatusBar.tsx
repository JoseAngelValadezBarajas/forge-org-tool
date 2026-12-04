import { DropdownMenuV2 } from '@corefoundry-labs/forge-ui';
import { FigmaIcon } from '../../../../design/figmaIcons';
import type { ApplicationShell } from '../../useApplicationShell';
import styles from './StatusBar.module.css';

/**
 * The desktop status bar (Figma 390:175): the real storage provider and its state on the left, the
 * app name on the right. The provider is also the control that switches storage. Hidden on phones,
 * where More shows storage.
 */
export function StatusBar({ shell }: { shell: ApplicationShell }) {
  const { storageSnapshot, storageLabel, configuredStorageProviders, go, selectStorageProvider } =
    shell;
  return (
    <footer
      className={styles.bar}
      data-testid="status-bar"
      data-hc-bridge=""
      data-node-id="390:175"
    >
      <DropdownMenuV2
        aria-label="Storage providers"
        placement="top"
        align="start"
        density="comfortable"
        trigger={
          <button
            type="button"
            className={styles.storage}
            aria-label={`Storage providers: ${storageLabel}`}
            data-status={storageSnapshot.status}
          >
            <span className={styles.dot} aria-hidden="true" />
            <span>{storageLabel}</span>
          </button>
        }
        items={[
          {
            id: 'configure-storage',
            label: 'Configure storage',
            icon: <FigmaIcon name="Settings" size={15} />,
            onSelect: () => go('/settings/storage'),
          },
          { type: 'separator', id: 'storage-separator' },
          ...configuredStorageProviders.map((provider) => ({
            id: `storage-${provider}`,
            label: `${provider === 'local' ? 'Local SQLite' : 'Supabase'}${
              storageSnapshot.provider === provider ? ' (active)' : ''
            }`,
            onSelect: () => selectStorageProvider(provider),
          })),
        ]}
      />
      <span className={styles.name}>Forge</span>
    </footer>
  );
}
