import { Link } from 'react-router-dom';
import { AlertV2, ButtonV2, CardV2, SelectV2 } from '@corefoundry-labs/forge-ui';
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
      <PageHeading title="Review" description="Terminar no es lo mismo que verificar." />

      <div className={styles.filters}>
        <ChipToggleGroup
          label="Review list"
          value={tab}
          onChange={review.setTab}
          options={[
            { id: 'pending', label: `Pendientes · ${review.pendingCount}` },
            { id: 'completed', label: 'Completados' },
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
          Filtros
        </ButtonV2>
      </div>

      {review.filtersOpen && (
        <div id="review-filters" className={styles.filterPanel}>
          <label htmlFor="review-project">Proyecto</label>
          <SelectV2
            id="review-project"
            size="sm"
            value={review.projectId}
            onChange={(event) => review.setProjectId(event.target.value)}
          >
            <option value="">Todos los proyectos</option>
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
            title={pendingTab ? 'Listos para revisar' : 'Completados recientemente'}
            count={visible.length}
          />
        </div>
        {visible.length === 0 ? (
          <p className={styles.empty}>
            {pendingTab
              ? 'Nada espera verificación. El trabajo llega aquí cuando pasa a Verify.'
              : 'Todavía no hay trabajo completado en este workspace.'}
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
                    <span>{pendingTab ? 'Revisar evidencia' : 'Abrir elemento'}</span>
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
          Verifica los criterios y la evidencia antes de mover el elemento a Done. Puedes devolverlo
          a In Progress si falta trabajo.
        </span>
        <span className={styles.helpNarrow}>
          Revisa los criterios y la evidencia antes de marcar Done.
        </span>
      </p>
    </div>
  );
}
