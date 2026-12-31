import { DropdownMenuV2 } from '@corefoundry-labs/forge-ui';
import { AlertV2, ButtonV2 } from '@forge-org/ui';
import { ChevronDown } from '@forge-org/ui';
import { FigmaIcon } from '../../design/figmaIcons';
import { DueDateDialog } from './DueDateDialog';
import { OrganizeDialog } from './OrganizeDialog';
import { CaptureField } from './CaptureField';
import { PageHeading } from './PageHeading';
import { SectionHeading } from './SectionHeading';
import { TaskList, TaskSection } from './TaskList';
import { TaskRow, taskMenuItems } from './TaskRow';
import styles from './TodayPage.module.css';
import {
  dueLabel,
  FOCUS_SECTIONS,
  focusSectionFor,
  type FocusSectionId,
  type TodayItem,
} from './todayModel';
import { TODAY_VIEWS, type TodayView } from './viewsModel';
import { useTodayController } from './useTodayController';

/** What each decision view is called on screen: the sidebar names the same views. */
const VIEW_TITLE: Record<TodayView, string> = {
  due: 'Today',
  upcoming: 'Upcoming',
  blocked: 'Blocked',
  verify: 'Review',
  stalled: 'Stalled',
  unorganized: 'Inbox',
};

export function TodayPage() {
  const {
    loading,
    error,
    text,
    setText,
    saving,
    preview,
    sections,
    progress,
    todayIso,
    openCount,
    inboxName,
    notice,
    dismissNotice,
    undoCompletion,
    captureRef,
    focusCapture,
    submitCapture,
    complete,
    changeDueDate,
    moveOverdueToToday,
    view,
    entries,
    counts,
    setView,
    projects,
    epicsByProject,
    organizing,
    organizeError,
    organizeSaving,
    openOrganize,
    closeOrganize,
    saveOrganize,
    dateTarget,
    openDateDialog,
    closeDateDialog,
    saveDate,
    retry,
  } = useTodayController();

  const date = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <p className={styles.status} role="status">
          Loading Today…
        </p>
      </div>
    );
  }

  const actions = { onComplete: complete, onChangeDate: changeDueDate, onOrganize: openOrganize };
  const viewMenu = TODAY_VIEWS.map(({ id }) => ({
    id: `view-${id}`,
    label: `${VIEW_TITLE[id]}${counts[id] > 0 ? ` · ${counts[id]}` : ''}${view === id ? ' (current)' : ''}`,
    onSelect: () => setView(id),
  }));

  return (
    <div className={styles.page} data-testid="today-page" data-hc-bridge="">
      <PageHeading
        title={VIEW_TITLE[view]}
        description={
          view === 'due' ? date : `${entries.length} ${entries.length === 1 ? 'task' : 'tasks'}`
        }
        action={
          <DropdownMenuV2
            aria-label="Views"
            align="end"
            density="comfortable"
            items={viewMenu}
            trigger={
              <button type="button" className={styles.viewsTrigger} aria-label="Views">
                <span>Views</span>
                <ChevronDown aria-hidden="true" size={14} />
              </button>
            }
          />
        }
      />

      <CaptureField
        value={text}
        onChange={setText}
        onSubmit={submitCapture}
        saving={saving}
        preview={preview}
        todayIso={todayIso}
        inputRef={captureRef}
      />

      {error && (
        <AlertV2 tone="error">
          {error}{' '}
          <ButtonV2 variant="ghost" size="sm" onClick={retry}>
            Retry
          </ButtonV2>
        </AlertV2>
      )}

      {notice && (
        <div className={styles.notice} role="status">
          <span>{notice.message}</span>
          {notice.undo && (
            <ButtonV2
              variant="ghost"
              size="sm"
              onClick={() => {
                const { item } = notice.undo!;
                undoCompletion(item);
              }}
            >
              Undo
            </ButtonV2>
          )}
          <ButtonV2 variant="ghost" size="sm" aria-label="Dismiss message" onClick={dismissNotice}>
            ×
          </ButtonV2>
        </div>
      )}

      {view !== 'due' ? (
        entries.length === 0 ? (
          <p className={styles.empty}>
            {TODAY_VIEWS.find((candidate) => candidate.id === view)?.empty}
          </p>
        ) : (
          <TaskSection aria-label={VIEW_TITLE[view]}>
            <SectionHeading id="today-view-title" title={VIEW_TITLE[view]} count={entries.length} />
            <TaskList>
              {entries.map(({ item, note }) => (
                <TodayTaskRow
                  key={`${item.projectId}:${item.feature.id}`}
                  item={item}
                  note={note}
                  todayIso={todayIso}
                  section={focusSectionFor(item.feature, todayIso)}
                  {...actions}
                  onSetDate={openDateDialog}
                />
              ))}
            </TaskList>
          </TaskSection>
        )
      ) : openCount === 0 ? (
        <p className={styles.empty}>
          Nothing to do yet. Type a task above and press Enter. It lands in {inboxName}; add a day
          like “friday” or “in 3 days” to give it a deadline.
        </p>
      ) : (
        FOCUS_SECTIONS.filter(({ id }) => sections[id].length > 0).map(({ id, title }) => (
          <TaskSection key={id} aria-labelledby={`today-${id}`} data-section={id}>
            <SectionHeading
              id={`today-${id}`}
              title={title}
              count={sections[id].length}
              tone={id === 'overdue' ? 'danger' : undefined}
              action={
                id === 'overdue' ? (
                  <button
                    type="button"
                    className={styles.headingAction}
                    onClick={moveOverdueToToday}
                  >
                    Move all to today
                  </button>
                ) : undefined
              }
            />
            <TaskList>
              {sections[id].map((item) => (
                <TodayTaskRow
                  key={`${item.projectId}:${item.feature.id}`}
                  item={item}
                  todayIso={todayIso}
                  section={id}
                  {...actions}
                  onSetDate={openDateDialog}
                />
              ))}
            </TaskList>
          </TaskSection>
        ))
      )}

      {view === 'due' && progress.total > 0 && (
        <p className={styles.progress} data-testid="daily-progress">
          <FigmaIcon name="CheckCircle" size={14} />
          <span>
            {progress.done} of {progress.total} {progress.total === 1 ? 'task' : 'tasks'} completed
          </span>
        </p>
      )}

      <button type="button" className={styles.fab} aria-label="New task" onClick={focusCapture}>
        <FigmaIcon name="Plus" size={22} />
      </button>

      {organizing && (
        <OrganizeDialog
          key={`${organizing.projectId}:${organizing.feature.id}`}
          item={organizing}
          projects={projects}
          epicsByProject={epicsByProject}
          saving={organizeSaving}
          error={organizeError}
          onSave={(values) => saveOrganize(organizing, values)}
          onClose={closeOrganize}
        />
      )}
      {dateTarget && (
        <DueDateDialog
          key={`${dateTarget.projectId}:${dateTarget.feature.id}`}
          item={dateTarget}
          onSave={(dueDate) => saveDate(dateTarget, dueDate)}
          onClose={closeDateDialog}
        />
      )}
    </div>
  );
}

/** Today's row: the secondary line says project, date and why the item is in this view. */
function TodayTaskRow({
  item,
  note,
  todayIso,
  section,
  onComplete,
  onChangeDate,
  onSetDate,
  onOrganize,
}: {
  item: TodayItem;
  note?: string;
  todayIso: string;
  section: FocusSectionId;
  onComplete: (item: TodayItem) => void;
  onChangeDate: (item: TodayItem, dueDate: string | null) => void;
  onSetDate: (item: TodayItem) => void;
  onOrganize: (item: TodayItem) => void;
}) {
  const { feature } = item;
  const overdue = !!feature.due_date && feature.due_date < todayIso;
  // The section already says "for today"; other dates are part of the secondary line.
  const showDate = !!feature.due_date && section !== 'today';
  const secondary = [
    feature.kind === 'bug' ? 'Bug' : null,
    item.projectName,
    showDate ? dueLabel(feature.due_date, todayIso) : null,
    note ?? null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <TaskRow
      item={item}
      secondary={secondary}
      overdue={overdue}
      onComplete={onComplete}
      menu={taskMenuItems(item, todayIso, { onOrganize, onChangeDate, onSetDate })}
    />
  );
}
