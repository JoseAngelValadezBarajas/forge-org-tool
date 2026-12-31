import { FormField, SelectV2, TextareaV2, TextInputV2 } from '@corefoundry-labs/forge-ui';
import { AlertV2, ButtonV2 } from '@forge-org/ui';
import { FigmaIcon } from '../../design/figmaIcons';
import { PageHeading } from '../today/index';
import { DATE_CHOICES, type DateChoice } from './newTaskModel';
import styles from './NewTaskPage.module.css';
import { useNewTaskController } from './useNewTaskController';

/**
 * New task (Figma 394:349 Windows, 394:494 Android): the full form behind quick capture. A view
 * only; saving goes through `useNewTaskController` and the shared `createTask`.
 */
export function NewTaskPage() {
  const {
    loading,
    values,
    setValue,
    projects,
    destination,
    titleProblem,
    titleRef,
    saving,
    error,
    loadError,
    submit,
    cancel,
  } = useNewTaskController();

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <p className={styles.status} role="status">
          Loading…
        </p>
      </div>
    );
  }

  return (
    <div className={styles.page} data-testid="new-task-page" data-hc-bridge="">
      <PageHeading title="New task" description="An idea is enough to start." />

      {loadError && <AlertV2 tone="error">{loadError}</AlertV2>}

      <form className={styles.editor} onSubmit={submit} aria-label="New task" noValidate>
        <div className={styles.field}>
          <FormField
            className={styles.formField}
            label="Title"
            required
            error={titleProblem ? 'Enter a title to capture the task.' : undefined}
          >
            <TextInputV2
              ref={titleRef}
              value={values.title}
              onChange={(event) => setValue('title', event.target.value)}
              autoComplete="off"
            />
          </FormField>
        </div>
        <div className={styles.field}>
          <FormField className={styles.formField} label="Notes (optional)">
            <TextareaV2
              rows={1}
              resize="none"
              value={values.notes}
              onChange={(event) => setValue('notes', event.target.value)}
            />
          </FormField>
        </div>
        <div className={styles.context}>
          <div className={`${styles.field} ${styles.selectField}`}>
            <FormField className={styles.formField} label="Project">
              <SelectV2
                className={styles.select}
                value={values.projectId}
                onChange={(event) => setValue('projectId', event.target.value)}
              >
                <option value="">No project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </SelectV2>
            </FormField>
            <FigmaIcon name="ChevronDown" size={13} className={styles.chevron} />
          </div>
          <div className={`${styles.field} ${styles.selectField}`}>
            <FormField className={styles.formField} label="Date">
              <SelectV2
                className={styles.select}
                value={values.dateChoice}
                onChange={(event) => setValue('dateChoice', event.target.value as DateChoice)}
              >
                {DATE_CHOICES.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </SelectV2>
            </FormField>
            <FigmaIcon name="ChevronDown" size={13} className={styles.chevron} />
            {values.dateChoice === 'custom' && (
              <TextInputV2
                type="date"
                aria-label="Chosen date"
                value={values.customDate}
                onChange={(event) => setValue('customDate', event.target.value)}
              />
            )}
          </div>
        </div>

        {error && <AlertV2 tone="error">{error}</AlertV2>}

        <div className={styles.actions}>
          <p className={styles.destination} data-testid="new-task-destination" aria-live="polite">
            {destination}
          </p>
          <ButtonV2
            type="button"
            variant="secondary"
            size="sm"
            className={`${styles.button} ${styles.cancel}`}
            onClick={cancel}
          >
            Cancel
          </ButtonV2>
          <ButtonV2
            type="submit"
            variant="primary"
            size="sm"
            className={`${styles.button} ${styles.submit}`}
            loading={saving}
          >
            Capture task
          </ButtonV2>
        </div>
      </form>

      <p className={styles.help}>Only the title is required. The rest can be filled in later.</p>
    </div>
  );
}
