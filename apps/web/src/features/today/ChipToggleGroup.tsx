import styles from './ChipToggleGroup.module.css';

type Option<T extends string> = { id: T; label: string };

type Props<T extends string> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
};

/**
 * The small tag-like switches of the frames (Pendientes / Completados, Esta semana / 30 días):
 * 24 px high, 11 px / 500, the selected one in the accent colour. A group of toggle buttons, so a
 * keyboard reaches each one and a screen reader hears which is pressed.
 */
export function ChipToggleGroup<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div className={styles.group} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={styles.chip}
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
