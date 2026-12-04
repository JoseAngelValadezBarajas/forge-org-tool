import type { FormEvent, KeyboardEvent, RefObject } from 'react';
import { FigmaIcon } from '../../design/figmaIcons';
import styles from './CaptureField.module.css';
import { dueLabel } from './todayModel';

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  saving: boolean;
  preview: { title: string; dueDate: string | null };
  todayIso: string;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Shift+Enter hands the text over to the full New task form. */
  onExpand?: () => void;
};

/** The minimal capture field of Figma 390:23 / 394:121: `+`, placeholder and `↵`. */
export function CaptureField({
  value,
  onChange,
  onSubmit,
  saving,
  preview,
  todayIso,
  inputRef,
  onExpand,
}: Props) {
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && event.shiftKey && onExpand) {
      event.preventDefault();
      onExpand();
    }
  }
  return (
    <>
      <form className={styles.capture} onSubmit={onSubmit} aria-label="Quick capture">
        {onExpand ? (
          <button
            type="button"
            className={styles.captureExpand}
            aria-label="New task"
            title="New task"
            onClick={onExpand}
          >
            <FigmaIcon name="Plus" size={18} />
          </button>
        ) : (
          <FigmaIcon name="Plus" size={18} className={styles.capturePlus} />
        )}
        <input
          ref={inputRef}
          className={styles.captureInput}
          aria-label="Capture a task"
          placeholder="Capture a task…"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
        />
        <button
          type="submit"
          className={styles.captureSubmit}
          aria-label="Add task"
          disabled={!preview.title || saving}
        >
          <span aria-hidden="true">↵</span>
        </button>
      </form>
      {preview.dueDate && (
        <p className={styles.preview} aria-live="polite">
          Due {dueLabel(preview.dueDate, todayIso)} · {preview.title}
        </p>
      )}
    </>
  );
}
