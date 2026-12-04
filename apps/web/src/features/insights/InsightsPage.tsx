import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { AlertV2, ButtonV2, StatisticV2 } from '@corefoundry-labs/forge-ui';
import { ChipToggleGroup, PageHeading } from '../today/index';
import { barRatio } from './insightsModel';
import styles from './InsightsPage.module.css';
import { useInsightsController } from './useInsightsController';

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * Insights (Figma 395:1469 Windows, 395:1649 Android): the workflow of the active workspace, not
 * a BI board. A view only; every number is derived in `insightsModel` from data already loaded.
 */
export function InsightsPage() {
  const insights = useInsightsController();
  const { activity, state } = insights;

  if (insights.loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <p className={styles.status} role="status">
          Loading Insights…
        </p>
      </div>
    );
  }

  const stats = [
    { id: 'completed', label: 'Completed', value: insights.completed, mobile: true },
    { id: 'blocked', label: 'Blocked', value: state.blocked, mobile: true },
    { id: 'progress', label: 'In progress', value: state.inProgress, mobile: false },
    { id: 'verify', label: 'In Verify', value: state.verify, mobile: false },
  ];
  const chartTitle = insights.period === 'week' ? 'Weekly activity' : 'Activity · 30 days';

  return (
    <div className={styles.page} data-testid="insights-page" data-hc-bridge="">
      <PageHeading
        title="Insights"
        description="Understand your workflow, not just your numbers."
      />

      <div className={styles.range}>
        <ChipToggleGroup
          label="Period"
          value={insights.period}
          onChange={insights.setPeriod}
          options={[
            { id: 'week', label: 'This week' },
            { id: '30d', label: '30 days' },
          ]}
        />
        {insights.workspaceName && (
          <span className={styles.scope} data-testid="insights-workspace">
            {insights.workspaceName}
          </span>
        )}
      </div>

      {insights.error && (
        <AlertV2 tone="error">
          {insights.error}{' '}
          <ButtonV2 variant="ghost" size="sm" onClick={insights.retry}>
            Retry
          </ButtonV2>
        </AlertV2>
      )}

      <div className={styles.stats} role="group" aria-label="Summary">
        {stats.map((stat) => (
          <StatisticV2
            key={stat.id}
            variant="card"
            className={styles.stat}
            data-mobile={stat.mobile}
            data-testid={`insights-${stat.id}`}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </div>

      <section className={styles.chart} aria-labelledby="insights-chart">
        <div className={styles.sectionRow}>
          <h2 id="insights-chart">{chartTitle}</h2>
          <span data-testid="insights-total">
            {plural(activity.total, 'completed', 'completed')}
          </span>
        </div>
        <ol className={styles.bars} aria-label={`${chartTitle}: completed per interval`}>
          {activity.buckets.map((bucket) => (
            <li key={bucket.id} className={styles.day}>
              <span className={styles.barArea} aria-hidden="true">
                <span
                  className={styles.bar}
                  data-current={bucket.current}
                  style={{ '--bar-ratio': barRatio(bucket.value, insights.max) } as CSSProperties}
                  data-value={bucket.value}
                />
              </span>
              <span className={styles.dayLabel} aria-hidden="true">
                {bucket.label}
              </span>
              <span className={styles.visuallyHidden}>
                {bucket.title}: {plural(bucket.value, 'completed', 'completed')}
              </span>
            </li>
          ))}
        </ol>
        <hr className={styles.divider} />
      </section>

      <section className={styles.attention} aria-labelledby="insights-attention">
        <div className={styles.sectionRow}>
          <h2 id="insights-attention">Attention</h2>
        </div>
        <ul className={styles.signals}>
          <li className={styles.signal}>
            <span data-testid="insights-blocked-signal">
              {state.blocked > 0
                ? `${plural(state.blocked, 'blocked item', 'blocked items')}`
                : 'No blocked items'}
            </span>
            {state.blocked > 0 && <Link to="/?view=blocked">View</Link>}
          </li>
          <li className={styles.signal}>
            <span data-testid="insights-verify-signal">
              {state.verify > 0
                ? `${plural(state.verify, 'item', 'items')} in Verify`
                : 'Nothing in Verify'}
            </span>
            {state.verify > 0 && <Link to="/review">Review</Link>}
          </li>
        </ul>
      </section>

      <p className={styles.note}>
        Blocked, In progress and In Verify are the state right now. Completed counts items in Done
        whose last update falls in the period; Forge does not store the completion date.
      </p>
    </div>
  );
}
