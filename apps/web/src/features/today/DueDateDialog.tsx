import { useState, type FormEvent } from 'react';
import { DialogV2 } from '@corefoundry-labs/forge-ui';
import { FormField, TextInputV2 } from '@forge-org/ui';
import { ButtonV2 } from '@forge-org/ui';
import styles from './OrganizeDialog.module.css';
import type { TodayItem } from './todayModel';

type Props = {
  item: TodayItem;
  onSave: (dueDate: string | null) => void;
  onClose: () => void;
};

/** Sets or clears the due date of a task: the date control that used to sit in every row. */
export function DueDateDialog({ item, onSave, onClose }: Props) {
  const [value, setValue] = useState(item.feature.due_date ?? '');

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(value || null);
  }

  return (
    <DialogV2
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Due date"
      description={item.feature.title}
    >
      <form className={styles.form} onSubmit={submit}>
        <FormField label="Due date">
          <TextInputV2
            type="date"
            aria-label="Due date"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </FormField>
        <div className={styles.actions}>
          <ButtonV2 type="button" variant="ghost" onClick={onClose}>
            Cancel
          </ButtonV2>
          <ButtonV2 type="submit">Save</ButtonV2>
        </div>
      </form>
    </DialogV2>
  );
}
