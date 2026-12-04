import type { ReactNode } from 'react';
import styles from './PageHeading.module.css';

type Props = { title: string; description: ReactNode; action?: ReactNode };

/** Title and secondary line of the frames (30/600 and 13/400 on Windows, 28 and 12 on a phone). */
export function PageHeading({ title, description, action }: Props) {
  return (
    <header className={styles.heading}>
      <div className={styles.headingText}>
        <h1>{title}</h1>
        <p className={styles.description}>{description}</p>
      </div>
      {action}
    </header>
  );
}
