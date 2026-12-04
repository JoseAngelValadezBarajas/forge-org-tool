import styles from './AcceptanceCriterionControl.module.css';

type Props = {
  /** Accessible name of the checkbox. */
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
};

/**
 * The mark of an acceptance criterion in the Work item frames (Figma 395:913): an empty circle
 * when pending and a bare check when satisfied, in the muted text colour, 20 px. It is a native
 * checkbox (role, checked state, keyboard and form behaviour come from the browser) whose box is
 * hidden and replaced by the drawn mark; a 44 px area around the mark is the touch target.
 *
 * Forge-specific on purpose: CheckboxV2 paints a filled box and cannot express this appearance
 * through its public API (recorded in the CoreFoundry inventory). It is not a generic checkbox.
 */
export function AcceptanceCriterionControl({ label, checked, disabled = false, onChange }: Props) {
  return (
    <span className={styles.root} data-checked={checked} data-disabled={disabled}>
      <input
        type="checkbox"
        className={styles.input}
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(event) => {
          if (!disabled) onChange?.(event.target.checked);
        }}
      />
      <svg className={styles.mark} viewBox="0 0 18 20" width="18" height="20" aria-hidden="true">
        {checked ? <path d="M3 10.4 7.2 14.6 15 6.2" /> : <circle cx="9" cy="10" r="6.25" />}
      </svg>
    </span>
  );
}
