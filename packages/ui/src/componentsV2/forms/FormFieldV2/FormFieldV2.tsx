import '@corefoundry-labs/forge-tokens/theme-v2/tokens.css';
import { AlertTriangle } from '../../../icons/AlertTriangle';
import {
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import styles from './FormFieldV2.module.css';

/** The props a control needs to be named, described and flagged by its field. */
export type FormFieldV2Control = {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
};

type ControlLike = {
  id?: string;
  'aria-describedby'?: string;
};

export type FormFieldV2Props = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** Visible label, associated with the control through htmlFor. */
  label: ReactNode;
  hint?: ReactNode;
  /** Presence marks the control invalid. The field never validates anything itself. */
  error?: ReactNode;
  /** Shows the indicator and sets aria-required. It does not enable native validation. */
  required?: boolean;
  /** Fixes the control id. Defaults to the id of an element child, then to a generated one. */
  controlId?: string;
  /** One control: an element (cloned with the control props) or a function that spreads them. */
  children: ReactElement<ControlLike> | ((control: FormFieldV2Control) => ReactNode);
};

export const FormFieldV2 = forwardRef<HTMLDivElement, FormFieldV2Props>(function FormFieldV2(
  { label, hint, error, required = false, controlId, children, className, ...props },
  ref,
) {
  const base = useId();
  const child = typeof children === 'function' || !isValidElement(children) ? undefined : children;
  const id = controlId ?? child?.props.id ?? `${base}-control`;
  const hintId = hint != null && hint !== false ? `${base}-hint` : undefined;
  const hasError = error != null && error !== false && error !== '';
  const errorId = `${base}-error`;
  const describedBy =
    [child?.props['aria-describedby'], hintId, hasError ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  const control: FormFieldV2Control = {
    id,
    ...(describedBy ? { 'aria-describedby': describedBy } : undefined),
    ...(hasError ? { 'aria-invalid': true as const } : undefined),
    ...(required ? { 'aria-required': true as const } : undefined),
  };

  return (
    <div
      {...props}
      ref={ref}
      className={[styles.root, className].filter(Boolean).join(' ')}
      data-invalid={hasError || undefined}
    >
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        )}
      </label>
      {typeof children === 'function'
        ? children(control)
        : child
          ? cloneElement(child, control)
          : children}
      {hintId && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      <div id={errorId} className={styles.error} aria-live="polite">
        {hasError && (
          <>
            <AlertTriangle className={styles.errorIcon} aria-hidden="true" />
            <span>{error}</span>
          </>
        )}
      </div>
    </div>
  );
});
