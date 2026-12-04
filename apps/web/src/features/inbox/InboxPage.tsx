import { AlertV2, ButtonV2 } from '@corefoundry-labs/forge-ui';
import {
  CaptureField,
  DueDateDialog,
  OrganizeDialog,
  PageHeading,
  SectionHeading,
  TaskList,
  TaskRow,
  TaskSection,
  taskMenuItems,
} from '../today/index';
import { inboxSecondary, itemKey } from './inboxModel';
import { OrganizeManyDialog } from './OrganizeManyDialog';
import styles from './InboxPage.module.css';
import { useInboxController } from './useInboxController';

/**
 * Inbox (Figma 394:121 Windows, 394:262 Android): capture first, organize later. A view only;
 * the state and the API calls are in `useInboxController`.
 */
export function InboxPage() {
  const inbox = useInboxController();
  const {
    loading,
    error,
    notice,
    pending,
    todayIso,
    selectedKeys,
    selectedCount,
    organizing,
    dateTarget,
  } = inbox;

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <p className={styles.status} role="status">
          Loading Inbox…
        </p>
      </div>
    );
  }

  const handlers = {
    onOrganize: inbox.openOrganize,
    onChangeDate: inbox.changeDueDate,
    onSetDate: inbox.openDateDialog,
  };
  const count = pending.length;
  const countText =
    selectedCount > 0
      ? `${selectedCount} of ${count} selected`
      : `${count} ${count === 1 ? 'item' : 'items'} to organize`;

  return (
    <div className={styles.page} data-testid="inbox-page" data-hc-bridge="">
      <PageHeading title="Inbox" description="Capture first. Organize later." />

      <CaptureField
        value={inbox.text}
        onChange={inbox.setText}
        onSubmit={inbox.submitCapture}
        saving={inbox.saving}
        preview={inbox.preview}
        todayIso={todayIso}
        inputRef={inbox.captureRef}
        onExpand={inbox.expandCapture}
      />

      {error && (
        <AlertV2 tone="error">
          {error}{' '}
          <ButtonV2 variant="ghost" size="sm" onClick={inbox.retry}>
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
                inbox.undoCompletion(item);
              }}
            >
              Undo
            </ButtonV2>
          )}
          <ButtonV2
            variant="ghost"
            size="sm"
            aria-label="Dismiss message"
            onClick={inbox.dismissNotice}
          >
            ×
          </ButtonV2>
        </div>
      )}

      {count === 0 ? (
        <p className={styles.empty} data-testid="inbox-empty">
          Nothing waiting. Type a task above and press Enter; it lands here until you organize it.
        </p>
      ) : (
        <>
          <TaskSection aria-labelledby="inbox-unorganized">
            <SectionHeading id="inbox-unorganized" title="Unorganized" count={count} />
            <TaskList>
              {pending.map((item) => {
                const key = itemKey(item);
                const isSelected = selectedKeys.has(key);
                return (
                  <TaskRow
                    key={key}
                    item={item}
                    secondary={inboxSecondary(item, todayIso)}
                    selected={isSelected}
                    onComplete={inbox.complete}
                    menu={taskMenuItems(item, todayIso, handlers, [
                      {
                        id: 'select',
                        label: isSelected ? 'Deselect' : 'Select to organize',
                        onSelect: () => inbox.toggleSelected(item),
                      },
                    ])}
                  />
                );
              })}
            </TaskList>
          </TaskSection>

          <hr className={styles.divider} />
          <div className={styles.triage}>
            <span
              className={styles.count}
              data-testid="inbox-count"
              data-selected={selectedCount > 0}
              aria-live="polite"
            >
              {countText}
            </span>
            <ButtonV2
              variant="secondary"
              size="sm"
              className={styles.organize}
              onClick={inbox.openBulk}
            >
              {selectedCount > 0 ? 'Organize selection' : 'Organize all tasks'}
            </ButtonV2>
          </div>
          <p className={styles.help}>
            <span className={styles.desktopOnly}>
              Assign a project, date or priority when useful. It is not required to capture an idea.
            </span>
            <span className={styles.mobileOnly}>
              Use a task’s action menu to select it for organizing.
            </span>
          </p>
        </>
      )}

      {organizing && (
        <OrganizeDialog
          key={itemKey(organizing)}
          item={organizing}
          projects={inbox.projects}
          epicsByProject={inbox.epicsByProject}
          saving={inbox.organizeSaving}
          error={inbox.organizeError}
          onSave={(values) => inbox.saveOrganize(organizing, values)}
          onClose={inbox.closeOrganize}
        />
      )}
      {dateTarget && (
        <DueDateDialog
          key={itemKey(dateTarget)}
          item={dateTarget}
          onSave={(dueDate) => inbox.saveDate(dateTarget, dueDate)}
          onClose={inbox.closeDateDialog}
        />
      )}
      {inbox.bulkOpen && (
        <OrganizeManyDialog
          count={inbox.targets.length}
          inboxProjectId={inbox.inboxProjectId}
          projects={inbox.projects}
          epicsByProject={inbox.epicsByProject}
          saving={inbox.bulkSaving}
          problems={inbox.bulkProblems}
          onSave={inbox.saveBulk}
          onClose={inbox.closeBulk}
        />
      )}
    </div>
  );
}
