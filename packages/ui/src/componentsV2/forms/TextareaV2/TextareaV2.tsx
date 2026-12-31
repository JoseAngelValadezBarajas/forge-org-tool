import '@corefoundry-labs/forge-tokens/theme-v2/tokens.css';
import { forwardRef, type TextareaHTMLAttributes } from 'react';
import styles from './TextareaV2.module.css';

export type TextareaV2Size = 'sm' | 'md' | 'lg';
export type TextareaV2Resize = 'vertical' | 'none';

export type TextareaV2Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'cols'> & {
  size?: TextareaV2Size;
  /** Vertical by default. Horizontal resizing is not offered: it breaks layouts. */
  resize?: TextareaV2Resize;
};

export const TextareaV2 = forwardRef<HTMLTextAreaElement, TextareaV2Props>(function TextareaV2(
  { size = 'md', resize = 'vertical', rows = 3, className, ...props },
  ref,
) {
  return (
    <textarea
      {...props}
      ref={ref}
      rows={rows}
      data-size={size}
      data-resize={resize}
      className={[styles.textarea, styles[size], className].filter(Boolean).join(' ')}
    />
  );
});
