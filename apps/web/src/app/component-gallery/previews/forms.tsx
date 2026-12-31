import type { ReactNode } from 'react';
import { CardV2, FilePicker, FormField, MultiSelect, SearchField, Textarea } from '@forge-org/ui';
import styles from '../ComponentGallery.module.css';

export function renderFormPreview(componentId: string): ReactNode | null {
  switch (componentId) {
    case 'textarea':
      return (
        <div className={styles.previewStack}>
          <CardV2>
            <FormField label="Default textarea">
              <Textarea placeholder="Type details" />
            </FormField>
          </CardV2>
          <CardV2>
            <FormField label="Invalid textarea" error="Add a short description.">
              <Textarea aria-invalid="true" defaultValue="" />
            </FormField>
          </CardV2>
          <CardV2>
            <FormField label="Disabled textarea" disabled>
              <Textarea disabled defaultValue="Read-only context" />
            </FormField>
          </CardV2>
        </div>
      );
    case 'form-field':
      return (
        <div className={styles.previewStack}>
          <CardV2>
            <FormField label="Field label" hint="Helpful hint">
              <input placeholder="Field value" />
            </FormField>
          </CardV2>
          <CardV2>
            <FormField label="Required field" required hint="Required for this example">
              <input placeholder="Field value" />
            </FormField>
          </CardV2>
          <CardV2>
            <FormField label="Invalid field" error="Enter a valid value.">
              <input aria-invalid="true" defaultValue="Invalid" />
            </FormField>
          </CardV2>
          <CardV2>
            <FormField label="Disabled field" disabled>
              <input disabled defaultValue="Unavailable" />
            </FormField>
          </CardV2>
        </div>
      );
    case 'search-field':
      return (
        <div className={styles.previewStack}>
          <CardV2>
            <SearchField aria-label="Empty search" placeholder="Search records" />
          </CardV2>
          <CardV2>
            <SearchField aria-label="Search with query" defaultValue="evidence" />
          </CardV2>
          <CardV2>
            <SearchField aria-label="Disabled search" disabled defaultValue="Unavailable" />
          </CardV2>
        </div>
      );
    case 'multi-select':
      return (
        <div className={styles.previewStack}>
          <MultiSelect
            presentation="checkboxList"
            label="Relevant evidence"
            name="host-evidence"
            defaultValue={['criteria', 'build']}
            options={[
              { value: 'criteria', label: 'Criteria evidence' },
              { value: 'build', label: 'Build report' },
            ]}
          />
          <MultiSelect
            presentation="checkboxList"
            label="Relevant evidence"
            options={[]}
            emptyMessage="No saved records available."
          />
        </div>
      );
    case 'file-picker':
      return (
        <div className={styles.previewStack}>
          <FilePicker
            title="Choose JSON file"
            description="Browse locally for a JSON file."
            metadata=".json · Max 8 MiB"
            accept="application/json,.json"
          />
          <FilePicker
            title="Choose JSON file"
            description="A selected file is handled by the consuming feature."
            metadata=".json · Max 8 MiB"
            accept="application/json,.json"
            state="selected"
          />
          <FilePicker
            title="Choose JSON file"
            description="The selected file exceeds the feature's configured limit."
            metadata=".json · Max 8 MiB"
            accept="application/json,.json"
            state="error"
          />
        </div>
      );
    default:
      return null;
  }
}
