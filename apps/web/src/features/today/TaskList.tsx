import type { ReactNode } from 'react';
import styles from './TaskList.module.css';

type SectionProps = {
  children: ReactNode;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'data-section'?: string;
};

/** A heading plus its rows; consecutive sections are separated by the frame's divider. */
export function TaskSection({ children, ...rest }: SectionProps) {
  return (
    <section className={styles.section} {...rest}>
      {children}
    </section>
  );
}

export function TaskList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}
