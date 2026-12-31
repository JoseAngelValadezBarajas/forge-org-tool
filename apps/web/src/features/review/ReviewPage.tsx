import { Link } from 'react-router-dom';
import { SelectV2 } from '@corefoundry-labs/forge-ui';
import { AlertV2, ButtonV2, CardV2 } from '@forge-org/ui';
import { FigmaIcon } from '../../design/figmaIcons';
import { ChipToggleGroup, PageHeading, SectionHeading } from '../today/index';
import { criteriaText, workItemKey } from './reviewModel';
import styles from './ReviewPage.module.css';
import { useReviewController } from './useReviewController';

/**
 * Review (Figma 395:1234 Windows, 395:1379 Android): work waiting in Verify. Finishing is not
 * the same as verifying. A view only; the state and the API reads are in `useReviewController`.
 */
export function ReviewPage() {
  const review = useReviewController();
  const { tab, visible } = review;

  if (review.loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <p className={styles.status} role="status">
          Loading Review…
        </p>
      </div>
    );
  }

  const pendingTab = tab === 'pending';
  return (
    <div className={styles.page} data-testid="review-page" data-hc-bridge="">
      <PageHeading title="Review" description="Finished is not the same as verified." />

      <div className={styles.filters}>
        <ChipToggleGroup
          label="Review list"
          value={tab}
          onChange={review.setTab}
          options={[
            { id: 'pending', label: `Pending · ${review.pendingCount}` },
            { id: 'completed', label: 'Completed' },
          ]}
        />
        <ButtonV2
          variant="secondary"
          size="sm"
          className={styles.filterButton}
          aria-expanded={review.filtersOpen}
          aria-controls="review-filters"
          onClick={review.toggleFilters}
        >
          Filters
        </ButtonV2>
      </div>

      {review.filtersOpen && (
        <div id="review-filters" className={styles.filterPanel}>
          <label htmlFor="review-project">Project</label>
          <SelectV2
            id="review-project"
            size="sm"
            value={review.projectId}
            onChange={(event) => review.setProjectId(event.target.value)}
          >
            <option value="">All projects</option>
            {review.projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </SelectV2>
        </div>
      )}

      {review.error && (
        <AlertV2 tone="error">
          {review.error}{' '}
          <ButtonV2 variant="ghost" size="sm" onClick={review.retry}>
            Retry
          </ButtonV2>
        </AlertV2>
      )}

      <section aria-labelledby="review-section" className={styles.section}>
        <div className={styles.sectionHead}>
          <SectionHeading
            id="review-section"
            title={pendingTab ? 'Ready for review' : 'Recently completed'}
            count={visible.length}
          />
        </div>
        {visible.length === 0 ? (
          <p className={styles.empty}>
            {pendingTab
              ? 'Nothing is waiting for verification. Work arrives here when it moves to Verify.'
              : 'No work has been completed in this workspace yet.'}
          </p>
        ) : (
          <ul className={styles.list}>
            {visible.map((item) => (
              <li key={`${item.projectId}:${item.feature.id}`}>
                <CardV2
                  variant="outlined"
                  as="article"
                  className={styles.card}
                  aria-label={item.feature.title}
                >
                  <p className={styles.meta}>
                    {workItemKey(item)} · {item.projectName}
                  </p>
                  <h3 className={styles.title}>{item.feature.title}</h3>
                  <p className={styles.criteria}>{criteriaText(review.criteriaFor(item))}</p>
                  <Link className={styles.action} to={review.detailPath(item)}>
                    <span>{pendingTab ? 'Review evidence' : 'Open item'}</span>
                    <span className={styles.chevron}>
                      <FigmaIcon name="ChevronRight" size={24} />
                    </span>
                  </Link>
                </CardV2>
              </li>
            ))}
          </ul>
        )}
      </section>

      <hr className={styles.divider} />
      <p className={styles.help}>
        <span className={styles.helpWide}>
          Check the criteria and the evidence before moving the item to Done. You can return it to
          In Progress if work is missing.
        </span>
        <span className={styles.helpNarrow}>
          Check the criteria and the evidence before marking Done.
        </span>
      </p>
    </div>
  );
}
