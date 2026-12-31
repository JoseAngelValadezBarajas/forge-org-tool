import { useState, type FormEvent } from 'react';
import type { Epic, Project } from '@forge-org/api-client';
import { DialogV2 } from '@corefoundry-labs/forge-ui';
import { FormField, SelectV2, TextInputV2 } from '@forge-org/ui';
import { AlertV2, ButtonV2 } from '@forge-org/ui';
import styles from './OrganizeManyDialog.module.css';
import { KEEP_DATES, type BulkValues } from './organizeMany';

type Props = {
  count: number;
  /** The Inbox project: tasks stay in it unless another project is chosen. */
  inboxProjectId: string | null;
  projects: Project[];
  epicsByProject: Record<string, Epic[]>;
  saving: boolean;
  problems: string[];
  onSave: (values: BulkValues) => void;
  onClose: () => void;
};

const NONE: BulkValues = { projectId: '', epicId: '', priority: '', date: KEEP_DATES };

/** One set of choices for several Inbox tasks: project, Epic, date and priority. */
export function OrganizeManyDialog({
  count,
  inboxProjectId,
  projects,
  epicsByProject,
  saving,
  problems,
  onSave,
  onClose,
}: Props) {
  const [values, setValues] = useState<BulkValues>(NONE);
  const epicProject = values.projectId || inboxProjectId || '';
  const epics = (epicsByProject[epicProject] ?? []).filter((epic) => !epic.archived_at);
  const dateMode = values.date.mode;

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(values);
  }

  return (
    <DialogV2
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Organize tasks"
      description={`${count} ${count === 1 ? 'task' : 'tasks'}`}
    >
      <form className={styles.form} onSubmit={submit}>
        <FormField label="Project">
          <SelectV2
            size="sm"
            value={values.projectId}
            onChange={(event) =>
              setValues({ ...values, projectId: event.target.value, epicId: '' })
            }
          >
            <option value="">Keep in Inbox</option>
            {projects
              .filter((project) => project.id !== inboxProjectId)
              .map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
          </SelectV2>
        </FormField>
        <FormField label="Epic">
          <SelectV2
            size="sm"
            value={values.epicId}
            onChange={(event) => setValues({ ...values, epicId: event.target.value })}
          >
            <option value="">No Epic</option>
            {epics.map((epic) => (
              <option key={epic.id} value={epic.id}>
                {epic.title}
              </option>
            ))}
          </SelectV2>
        </FormField>
        <div className={styles.pair}>
          <FormField label="Date">
            <SelectV2
              size="sm"
              value={dateMode}
              onChange={(event) => {
                const mode = event.target.value;
                setValues({
                  ...values,
                  date:
                    mode === 'set'
                      ? { mode: 'set', value: '' }
                      : mode === 'clear'
                        ? { mode: 'clear' }
                        : KEEP_DATES,
                });
              }}
            >
              <option value="keep">Keep dates</option>
              <option value="set">Set a date</option>
              <option value="clear">Clear dates</option>
            </SelectV2>
          </FormField>
          <FormField label="Priority">
            <SelectV2
              size="sm"
              value={values.priority}
              onChange={(event) => setValues({ ...values, priority: event.target.value })}
            >
              <option value="">Keep priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </SelectV2>
          </FormField>
        </div>
        {values.date.mode === 'set' && (
          <FormField label="Due date">
            <TextInputV2
              type="date"
              value={values.date.value}
              onChange={(event) =>
                setValues({ ...values, date: { mode: 'set', value: event.target.value } })
              }
            />
          </FormField>
        )}
        {problems.length > 0 && (
          <AlertV2 tone="error">
            <p className={styles.problemsTitle}>These could not be fully organized:</p>
            <ul className={styles.problems}>
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </AlertV2>
        )}
        <div className={styles.actions}>
          <ButtonV2 type="button" variant="ghost" onClick={onClose}>
            {problems.length > 0 ? 'Close' : 'Cancel'}
          </ButtonV2>
          <ButtonV2 type="submit" loading={saving} disabled={count === 0}>
            Organize
          </ButtonV2>
        </div>
      </form>
    </DialogV2>
  );
}
