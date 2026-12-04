import { AlertV2, ButtonV2 } from '@corefoundry-labs/forge-ui';
import {
  DueDateDialog,
  OrganizeDialog,
  PageHeading,
  SectionHeading,
  TaskList,
  TaskRow,
  TaskSection,
  dueLabel,
  taskMenuItems,
} from '../today/index';
import { dayTitle, shortDate } from './calendarModel';
import { MonthlyCalendar } from './MonthlyCalendar';
import styles from './UpcomingPage.module.css';
import { useUpcomingController } from './useUpcomingController';

/**
 * Upcoming (Figma 394:586 Windows, 394:848 Android): the month and the days ahead. A view only;
 * everything that changes lives in `useUpcomingController` and the shared task actions.
 */
export function UpcomingPage() {
  const upcoming = useUpcomingController();
  const { loading, error, notice, selected, organizing, dateTarget, todayIso, locale } = upcoming;

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <p className={styles.status} role="status">
          Loading Upcoming…
        </p>
      </div>
    );
  }

  const handlers = {
    onOrganize: upcoming.openOrganize,
    onChangeDate: upcoming.changeDueDate,
    onSetDate: upcoming.openDateDialog,
  };
  const listed = selected ? upcoming.dayTasks : upcoming.agenda;
  const heading = selected ? dayTitle(selected, locale) : 'Upcoming days';

  return (
    <div className={styles.page} data-testid="upcoming-page" data-hc-bridge="">
      <PageHeading title="Upcoming" description="Your commitments, without losing sight of time." />

      {error && (
        <AlertV2 tone="error">
          {error}{' '}
          <ButtonV2 variant="ghost" size="sm" onClick={upcoming.retry}>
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
                upcoming.undoCompletion(item);
              }}
            >
              Undo
            </ButtonV2>
          )}
          <ButtonV2
            variant="ghost"
            size="sm"
            aria-label="Dismiss message"
            onClick={upcoming.dismissNotice}
          >
            ×
          </ButtonV2>
        </div>
      )}

      <div className={styles.layout}>
        <MonthlyCalendar
          title={upcoming.title}
          weekdays={upcoming.weekdays}
          weekdayNames={upcoming.weekdayNames}
          weeks={upcoming.weeks}
          tasks={upcoming.byDate}
          todayIso={todayIso}
          selected={selected}
          focused={upcoming.focused}
          locale={locale}
          onSelect={upcoming.select}
          onFocusDay={upcoming.focusDay}
          onStep={upcoming.step}
        />
        <TaskSection aria-labelledby="agenda-title">
          <SectionHeading
            id="agenda-title"
            title={heading}
            count={listed.length}
            action={
              selected ? (
                <button type="button" className={styles.showAll} onClick={upcoming.clearSelection}>
                  Show upcoming days
                </button>
              ) : undefined
            }
          />
          {listed.length === 0 ? (
            <p className={styles.empty} data-testid="agenda-empty">
              {selected ? 'Nothing is due this day.' : 'Nothing is due in the next two weeks.'}
            </p>
          ) : (
            <TaskList>
              {listed.map((item) => (
                <TaskRow
                  key={`${item.projectId}:${item.feature.id}`}
                  item={item}
                  className={styles.agendaItem}
                  secondary={[
                    item.feature.due_date ? shortDate(item.feature.due_date, locale) : null,
                    item.projectName,
                    item.feature.due_date && item.feature.due_date < todayIso
                      ? dueLabel(item.feature.due_date, todayIso)
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  overdue={!!item.feature.due_date && item.feature.due_date < todayIso}
                  onComplete={upcoming.complete}
                  menu={taskMenuItems(item, todayIso, handlers, [
                    {
                      id: 'complete',
                      label: 'Complete',
                      onSelect: () => upcoming.complete(item),
                    },
                  ])}
                />
              ))}
            </TaskList>
          )}
        </TaskSection>
      </div>

      <p className={styles.help}>Select a day to review its tasks.</p>

      {organizing && (
        <OrganizeDialog
          key={`${organizing.projectId}:${organizing.feature.id}`}
          item={organizing}
          projects={upcoming.projects}
          epicsByProject={upcoming.epicsByProject}
          saving={upcoming.organizeSaving}
          error={upcoming.organizeError}
          onSave={(values) => upcoming.saveOrganize(organizing, values)}
          onClose={upcoming.closeOrganize}
        />
      )}
      {dateTarget && (
        <DueDateDialog
          key={`${dateTarget.projectId}:${dateTarget.feature.id}`}
          item={dateTarget}
          onSave={(dueDate) => upcoming.saveDate(dateTarget, dueDate)}
          onClose={upcoming.closeDateDialog}
        />
      )}
    </div>
  );
}
