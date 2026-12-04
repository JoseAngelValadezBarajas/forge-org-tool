import { Link } from 'react-router-dom';
import { ListItemV2 } from '@corefoundry-labs/forge-ui';
import { FigmaIcon } from '../../../../design/figmaIcons';
import { useTodayCounts } from '../../../../features/today';
import { DESTINATIONS, moreDestinations, type DestinationId } from '../../destinations';
import styles from './MoreView.module.css';

export interface MoreViewProps {
  /** What the bottom bar shows; the rest of the secondary destinations are listed here. */
  visibleInBar: DestinationId[];
  settingsPath: string;
  storageLabel: string;
  storageDetail: string;
  /** Where the data lives: this device, or the user's own cloud project. */
  storageKind: 'local' | 'cloud';
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/** Secondary navigation (Figma 395:2048): the destinations the bar leaves out, settings, storage. */
export function MoreView({
  visibleInBar,
  settingsPath,
  storageLabel,
  storageDetail,
  storageKind,
}: MoreViewProps) {
  const counts = useTodayCounts();

  const detail = (id: DestinationId): string => {
    if (id === 'review') {
      if (!counts) return 'Work waiting for verification';
      return counts.review > 0
        ? `${plural(counts.review, 'item', 'items')} waiting`
        : 'Nothing waiting for verification';
    }
    if (id === 'inbox') {
      return counts && counts.inbox > 0
        ? `${plural(counts.inbox, 'item', 'items')} without an Epic`
        : 'Inbox items without an Epic';
    }
    if (id === 'upcoming') return 'Work due in the next two weeks';
    if (id === 'insights') return 'Activity and bottlenecks · not available yet';
    return DESTINATIONS[id].note ?? '';
  };

  return (
    <section
      className={styles.more}
      aria-labelledby="more-title"
      data-testid="more-view"
      data-hc-bridge=""
    >
      <div className={styles.heading}>
        <h1 id="more-title" className={styles.title}>
          More
        </h1>
        <p className={styles.lede}>Your workspace, at a glance.</p>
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
                secondary={detail(id)}
                control={destination.path ? Link : undefined}
                controlProps={destination.path ? { to: destination.path } : undefined}
                disabled={!destination.path}
                chevron={false}
                end={
                  destination.path ? (
                    <span className={styles.chevron}>
                      <FigmaIcon name="ChevronRight" size={16} />
                    </span>
                  ) : undefined
                }
              />
            );
          })}
          <ListItemV2
            as="li"
            title="Settings"
            secondary="Theme, data and reminders"
            control={Link}
            controlProps={{ to: settingsPath }}
            chevron={false}
            end={
              <span className={styles.chevron}>
                <FigmaIcon name="ChevronRight" size={16} />
              </span>
            }
          />
        </ul>
      </section>
      <section className={styles.section} aria-labelledby="more-storage">
        <h2 id="more-storage" className={styles.sectionTitle}>
          Storage
        </h2>
        <Link to="/settings/storage" className={styles.provider} data-testid="more-storage">
          <FigmaIcon name="Folder" size={18} />
          <span className={styles.providerName}>{storageLabel}</span>
          <span className={styles.tag} data-kind={storageKind}>
            {storageKind === 'cloud' ? 'Cloud' : 'Local'}
          </span>
        </Link>
        <p className={styles.caption}>{storageDetail}</p>
      </section>
    </section>
  );
}
