import type { ReactNode } from 'react';
import styles from './SectionHeading.module.css';

type Props = {
  id: string;
  title: string;
  count: number;
  action?: ReactNode;
  tone?: 'danger';
};

/** `TITLE  n` in the small uppercase label of the frames, with an optional trailing action. */
export function SectionHeading({ id, title, count, action, tone }: Props) {
  return (
    <div className={styles.sectionHeading} data-tone={tone}>
      <h2 id={id}>
        <span>{title}</span> <span className={styles.count}>{count}</span>
      </h2>
      {action}
    </div>
  );
}
