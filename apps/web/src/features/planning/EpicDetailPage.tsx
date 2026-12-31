import { FigmaIcon } from '../../design/figmaIcons';
import { DropdownMenuV2 } from '@corefoundry-labs/forge-ui';
import { SelectV2, TextInputV2 } from '@forge-org/ui';
import { AlertV2, ButtonV2, CardV2, FeedbackStateV2 } from '@forge-org/ui';
import type { Feature } from '@forge-org/api-client';
import { Link, useParams } from 'react-router-dom';
import { PLANNING_COLUMN_STATUSES, PriorityOptions } from './components';
import type { PlanningColumnStatus } from './components/KanbanColumn/KanbanColumn';
import { useEpicDetailController } from './useEpicDetailController';
import { EpicEditDialog } from './epic-detail/EpicEditDialog';
import { WorkItemCreateDialog } from './epic-detail/WorkItemCreateDialog';
import styles from './EpicDetailPage.module.css';

export function EpicDetailPage() {
  const { workspaceId, projectId, epicId } = useParams();
  return <WorkBoard key={`${workspaceId}/${projectId}/${epicId ?? ''}`} />;
}

function WorkBoard() {
  const model = useEpicDetailController();
  const {
    project,
    epic,
    epicId,
    projectId,
    workspaceId,
    isMobile,
    mobileStatus,
    readOnly,
    filteredFeatures,
    legacyFeatures,
    loading,
    error,
    openCreate,
    changeColumn,
    moveFeature,
    featurePointerDrag,
  } = model;
  const projectPath = `/planning/${workspaceId}/${projectId}`;
  const position = PLANNING_COLUMN_STATUSES.findIndex(({ value }) => value === mobileStatus);
  const columns = isMobile
    ? PLANNING_COLUMN_STATUSES.slice(position, position + 1)
    : PLANNING_COLUMN_STATUSES;
  const extraFilters = (
    <>
      <TextInputV2
        size="sm"
        aria-label="Find Work Items"
        placeholder="Search"
        value={model.featureSearch}
        onChange={(event) => model.setFeatureSearch(event.target.value)}
      />
      <TextInputV2
        size="sm"
        aria-label="Filter Work Items by tag"
        placeholder="Tag"
        value={model.featureTag}
        onChange={(event) => model.setFeatureTag(event.target.value)}
      />
    </>
  );
  const filters = (
    <>
      <SelectV2
        className={styles.filter}
        size="sm"
        aria-label="Work Item type"
        value={model.featureKind}
        onChange={(event) => model.setFeatureKind(event.target.value)}
      >
        <option value="all">All types</option>
        <option value="story">Story</option>
        <option value="bug">Bug</option>
      </SelectV2>
      <SelectV2
        className={styles.filter}
        size="sm"
        aria-label="Work Item priority"
        value={model.featurePriority}
        onChange={(event) => model.setFeaturePriority(event.target.value)}
      >
        <option value="all">Priority</option>
        <PriorityOptions />
      </SelectV2>
    </>
  );

  function renderItem(item: Feature) {
    const kind = item.kind === 'bug' ? 'Bug' : 'Story';
    return (
      <CardV2
        data-layout="flow"
        key={item.id}
        as="article"
        variant="outlined"
        className={styles.item}
        aria-label={item.title}
        data-testid="board-work-item"
        data-dragging={featurePointerDrag.draggingId === item.id}
        onPointerDown={
          readOnly || isMobile ? undefined : (event) => featurePointerDrag.start(item.id, event)
        }
        draggable={!readOnly && !isMobile}
        onDragStart={(event) => {
          event.dataTransfer.setData('text/forge-feature-id', item.id);
          event.dataTransfer.effectAllowed = 'move';
        }}
      >
        <span className={styles.identifier} title={item.id}>
          {item.kind === 'bug' ? 'BUG' : 'US'}-{item.id.slice(0, 8).toUpperCase()}
        </span>
        <Link className={styles.itemLink} to={`${projectPath}/features/${item.id}`}>
          {item.title}
        </Link>
        <span className={styles.meta}>
          {kind} · <span>{item.priority}</span>
        </span>
        {!readOnly && (
          <DropdownMenuV2
            aria-label={`Move ${item.title} to status`}
            align="end"
            items={[
              ...PLANNING_COLUMN_STATUSES.map(({ label, value }) => ({
                label,
                id: value,
                disabled: value === item.status,
                onSelect: () => {
                  void moveFeature(item, { status: value });
                },
              })),
              { type: 'separator', id: 'priority-separator' },
              ...(['low', 'medium', 'high', 'critical'] as const).map((priority) => ({
                id: priority,
                label: `Priority · ${priority}`,
                disabled: priority === item.priority,
                onSelect: () => {
                  void moveFeature(item, { priority });
                },
              })),
            ]}
            trigger={
              <ButtonV2 variant="ghost" className={styles.move} aria-label={`Move ${item.title}`}>
                ⋯
              </ButtonV2>
            }
          />
        )}
      </CardV2>
    );
  }

  return (
    <div className={styles.stack} data-hc-bridge="">
      <header className={styles.heading}>
        <h1>Board</h1>
        <p>
          {project && <Link to={`/projects/${workspaceId}/${projectId}`}>{project.name}</Link>}
          {epic && <> / {epic.title}</>}
        </p>
        {project && (
          <details className={styles.mobileFilters}>
            <summary aria-label="Board filters">⋯</summary>
            <div>
              {isMobile && filters}
              {extraFilters}
            </div>
          </details>
        )}
      </header>
      {loading && <FeedbackStateV2 state="loading" title="Loading Board…" />}
      {error && (
        <AlertV2
          tone="error"
          actions={
            <ButtonV2 variant="secondary" onClick={() => void model.load()}>
              Retry
            </ButtonV2>
          }
        >
          {error}
        </AlertV2>
      )}
      {project && (!epicId || epic?.id === epicId) && !loading && (
        <>
          {model.saved && <AlertV2 tone="success">Epic saved.</AlertV2>}
          {readOnly && (
            <AlertV2 tone="info">
              {epic?.archived_at ? 'This Epic is archived.' : 'This is an archived project.'} Board
              is read-only.
            </AlertV2>
          )}
          {!isMobile && (
            <div className={styles.toolbar}>
              {filters}
              {!readOnly && (
                <ButtonV2
                  className={styles.primary}
                  aria-label="New Work Item"
                  onClick={() => openCreate()}
                >
                  + Work item
                </ButtonV2>
              )}
            </div>
          )}
          {isMobile && (
            <div className={styles.selector} role="group" aria-label="Board columns">
              <ButtonV2
                variant="ghost"
                aria-label="Previous column"
                aria-disabled={position === 0}
                onClick={() => changeColumn(-1)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                    event.preventDefault();
                    changeColumn(event.key === 'ArrowLeft' ? -1 : 1);
                  }
                }}
              >
                <FigmaIcon name="ArrowLeft" size={18} />
              </ButtonV2>
              <span aria-live="polite">
                {columns[0]?.label} · {position + 1}/5
              </span>
              <ButtonV2
                variant="ghost"
                aria-label="Next column"
                aria-disabled={position === 4}
                onClick={() => changeColumn(1)}
              >
                <FigmaIcon name="ArrowRight" size={18} />
              </ButtonV2>
            </div>
          )}
          <div
            className={styles.board}
            aria-label={epic ? 'Epic Board' : 'Project Board'}
            data-testid="epic-work-item-board"
            role="region"
            tabIndex={0}
            onTouchStart={isMobile ? model.startSwipe : undefined}
            onTouchEnd={isMobile ? model.finishSwipe : undefined}
          >
            {columns.map(({ value, label }) => {
              const items = filteredFeatures.filter(({ status }) => status === value);
              return (
                <section
                  key={value}
                  data-kanban-status={value}
                  aria-label={label}
                  className={styles.column}
                  data-testid={`kanban-column-${value}`}
                  onDragOver={(event) => {
                    if (!readOnly) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const id = event.dataTransfer.getData('text/forge-feature-id');
                    const item = filteredFeatures.find((feature) => feature.id === id);
                    if (item && item.status !== value) void moveFeature(item, { status: value });
                  }}
                >
                  <h2>
                    {label}
                    <span>{items.length}</span>
                  </h2>
                  {items.map(renderItem)}
                  {!readOnly && (
                    <ButtonV2
                      variant="ghost"
                      className={styles.add}
                      aria-label={`Add work item to ${label}`}
                      onClick={() => openCreate(value as PlanningColumnStatus)}
                    >
                      + Add
                    </ButtonV2>
                  )}
                </section>
              );
            })}
          </div>
          <p className={styles.help}>
            {isMobile
              ? 'Swipe or change column to see Backlog, Ready, Verify and Done.'
              : 'Five shared states. Open any item to see its criteria and evidence.'}
          </p>
          {model.features.length === 0 && (
            <p>
              {epic
                ? 'No work items linked to this Epic yet.'
                : 'No work items in this project yet.'}
            </p>
          )}
          {isMobile && !readOnly && (
            <ButtonV2
              className={styles.primary}
              aria-label="New Work Item"
              onClick={() => openCreate()}
            >
              + Work item
            </ButtonV2>
          )}
          {legacyFeatures.length > 0 && (
            <details>
              <summary>Legacy Work Items</summary>
              {legacyFeatures.map(renderItem)}
            </details>
          )}
          {epic && (
            <details className={styles.epicActions}>
              <summary>Epic actions</summary>
              <div>
                {epic.description && <p>{epic.description}</p>}
                {!readOnly && (
                  <ButtonV2 variant="ghost" onClick={() => model.setEditing(true)}>
                    Edit Epic
                  </ButtonV2>
                )}
                <Link to={`/transfer/${workspaceId}/${projectId}/epics/${epicId}`}>
                  Import / export Epic
                </Link>
                <Link to={`/transfer/${workspaceId}/${projectId}/work-items/${epicId}`}>
                  Import / export Stories and Bugs
                </Link>
              </div>
            </details>
          )}
          <EpicEditDialog {...model} />
          <WorkItemCreateDialog {...model} />
        </>
      )}
    </div>
  );
}
