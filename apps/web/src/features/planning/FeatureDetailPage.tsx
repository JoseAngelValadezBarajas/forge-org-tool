import { Link } from 'react-router-dom';
import { SelectV2 } from '@corefoundry-labs/forge-ui';
import { AlertV2, ButtonV2, CardV2 } from '@forge-org/ui';
import { FigmaIcon } from '../../design/figmaIcons';
import { PLANNING_COLUMN_STATUSES } from './components/KanbanColumn/KanbanColumn';
import { PriorityOptions, StatusOptions } from './components';
import { BugEvidence } from './detail/BugEvidence';
import { BugReproduction } from './detail/BugReproduction';
import { CriteriaPanel } from './detail/CriteriaPanel';
import { FeatureEditDialog } from './detail/FeatureEditDialog';
import { titleCase, workItemActions, workItemIdentifier } from './detail/model';
import { TasksPanel } from './detail/TasksPanel';
import styles from './WorkItem.module.css';
import { useFeatureDetailPage } from './useFeatureDetailPage';

/**
 * Work item (Figma 395:916 Windows, 395:1096 Android): one flat page for a User Story or a Bug.
 * The persisted entities are the same; this is only their presentation. Capabilities that the
 * frame does not show (tasks, dependencies, notes, navigation, screenshots of a Bug) live in the
 * "Más detalles" section. A view only; the state and the API calls are in `useFeatureDetailPage`.
 */
export function FeatureDetailPage() {
  const model = useFeatureDetailPage();
  const {
    editing,
    setEditing,
    workspaceId,
    projectId,
    dependencies,
    error,
    feature,
    archived,
    isBug,
    selectedTags,
    moving,
    moveError,
    epicName,
    projectName,
    moveStatus,
    changePriority,
    featureName,
    chooseBugScreenshot,
  } = model;

  const actions = feature && !archived ? workItemActions(feature.status) : [];
  const knownStatus = PLANNING_COLUMN_STATUSES.some((item) => item.value === feature?.status);
  const busy = archived || moving || editing;
  return (
    <section
      className={styles.page}
      aria-label={isBug ? 'Bug detail' : 'Story detail'}
      data-testid="work-item-page"
      data-hc-bridge=""
    >
      <header className={styles.heading}>
        <h1>Work item</h1>
        <p>
          {projectName && <>{projectName} / </>}
          {feature?.epic_id ? (
            <Link to={`/planning/${workspaceId}/${projectId}/epics/${feature.epic_id}`}>
              {epicName}
            </Link>
          ) : (
            'No epic'
          )}
        </p>
      </header>

      {(error || moveError) && <AlertV2 tone="error">{error || moveError}</AlertV2>}
      {archived && <AlertV2 tone="info">Archived work item · read-only</AlertV2>}

      {feature && (
        <>
          <div className={styles.identity}>
            <span className={styles.tag} data-accent="true" title={feature.id}>
              {workItemIdentifier(feature)}
            </span>
            <span className={styles.tag}>{titleCase(feature.status)}</span>
            {isBug && (
              <span className={styles.tag}>
                {titleCase(feature.bug_severity ?? 'medium')} severity
              </span>
            )}
            <span className={styles.spacer} />
            {!archived && (
              <button
                type="button"
                className={styles.edit}
                aria-label="Edit details"
                disabled={moving}
                onClick={() => setEditing(true)}
              >
                <FigmaIcon name="Edit" size={16} />
              </button>
            )}
          </div>
          <h2 className={styles.title}>{feature.title}</h2>
          <p className={styles.description}>{feature.description || 'No description.'}</p>

          {editing && <FeatureEditDialog {...model} feature={feature} />}

          <dl className={styles.properties} aria-label="Work item properties">
            <div className={styles.field}>
              <dt>
                <label htmlFor="work-item-status">Status</label>
              </dt>
              <dd>
                <SelectV2
                  id="work-item-status"
                  size="sm"
                  className={styles.select}
                  aria-label="Work item status"
                  value={feature.status ?? 'backlog'}
                  disabled={busy}
                  onChange={(event) => void moveStatus(event.target.value as typeof feature.status)}
                >
                  {!knownStatus && (
                    <option value={feature.status}>{titleCase(feature.status)}</option>
                  )}
                  <StatusOptions />
                </SelectV2>
              </dd>
            </div>
            <div className={styles.field}>
              <dt>
                <label htmlFor="work-item-priority">Priority</label>
              </dt>
              <dd>
                <SelectV2
                  id="work-item-priority"
                  size="sm"
                  className={styles.select}
                  aria-label="Work item priority"
                  value={feature.priority}
                  disabled={busy}
                  onChange={(event) =>
                    void changePriority(event.target.value as typeof feature.priority)
                  }
                >
                  <PriorityOptions capitalize />
                </SelectV2>
              </dd>
            </div>
            <div className={styles.field}>
              <dt>Project</dt>
              <dd className={styles.value}>{projectName || '—'}</dd>
            </div>
            <div className={styles.field}>
              <dt>Type</dt>
              <dd className={styles.value}>{isBug ? 'Bug' : 'User Story'}</dd>
            </div>
          </dl>

          <hr className={styles.divider} />
          <CriteriaPanel {...model} />
          <hr className={styles.divider} />

          <div className={styles.attachments}>
            <FigmaIcon name="Link" size={16} />
            <span>Evidence and attachments</span>
            {isBug ? (
              !archived && (
                <button
                  type="button"
                  className={styles.add}
                  onClick={() => void chooseBugScreenshot()}
                >
                  + Add
                </button>
              )
            ) : (
              <span className={styles.note}>Las capturas se adjuntan a los Bugs.</span>
            )}
          </div>

          {actions.length > 0 && (
            <div className={styles.actions}>
              {actions.map((action) => (
                <ButtonV2
                  key={action.status}
                  className={styles.action}
                  data-primary={action.primary}
                  disabled={busy}
                  onClick={() => void moveStatus(action.status)}
                >
                  {action.label}
                </ButtonV2>
              ))}
            </div>
          )}
          {feature.status === 'done' && !archived && (
            <p className={styles.state}>Completed. You can return it from Status.</p>
          )}

          <details className={styles.more} open={isBug}>
            <summary>
              More details · {model.tasks.length} subtasks · {dependencies.length} dependencies
            </summary>
            <div className={styles.moreBody}>
              {isBug && <BugReproduction feature={feature} />}
              {isBug && <BugEvidence {...model} feature={feature} />}
              {(feature.goal || feature.notes || selectedTags.length > 0) && (
                <section className={styles.notes} aria-label="Notes">
                  {feature.goal && (
                    <>
                      <h3>Goal</h3>
                      <p>{feature.goal}</p>
                    </>
                  )}
                  {feature.notes && (
                    <>
                      <h3>Notes</h3>
                      <p>{feature.notes}</p>
                    </>
                  )}
                  {selectedTags.length > 0 && (
                    <>
                      <h3>Tags</h3>
                      <p>{selectedTags.join(', ')}</p>
                    </>
                  )}
                </section>
              )}
              <TasksPanel {...model} />
              {dependencies.length > 0 && (
                <CardV2
                  variant="outlined"
                  as="section"
                  aria-label="Dependencies"
                  className={styles.notes}
                >
                  <h3>Dependencies</h3>
                  <ul>
                    {dependencies.map((item) => (
                      <li key={item.id}>
                        {featureName(item.blocking_feature_id)} blocks{' '}
                        {featureName(item.blocked_feature_id)}
                      </li>
                    ))}
                  </ul>
                </CardV2>
              )}
              <nav aria-label="Work item navigation">
                <Link to={`/planning/${workspaceId}/${projectId}/board`}>Project board</Link>
                {feature.epic_id && (
                  <Link to={`/planning/${workspaceId}/${projectId}/epics/${feature.epic_id}`}>
                    Epic board
                  </Link>
                )}
                {feature.epic_id && (
                  <Link to={`/transfer/${workspaceId}/${projectId}/work-items/${feature.epic_id}`}>
                    Export Work Items
                  </Link>
                )}
                <Link to={`/transfer/${workspaceId}/${projectId}/tasks/${feature.id}`}>
                  Import / export Tasks
                </Link>
              </nav>
            </div>
          </details>
        </>
      )}
      <p className={styles.disclaimer}>
        Planning records describe intended work; status changes do not claim execution or delivery.
      </p>
    </section>
  );
}
