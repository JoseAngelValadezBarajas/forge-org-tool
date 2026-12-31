import type { ComponentProps } from 'react';
import { Link } from 'react-router-dom';
import { DropdownMenuV2 } from '@corefoundry-labs/forge-ui';
import { CheckboxV2 } from '@forge-org/ui';
import styles from './TaskRow.module.css';
import type { TodayItem } from './todayModel';

export type TaskMenuItem = NonNullable<ComponentProps<typeof DropdownMenuV2>['items']>[number];

type Handlers = {
  onOrganize: (item: TodayItem) => void;
  onChangeDate: (item: TodayItem, dueDate: string | null) => void;
  onSetDate: (item: TodayItem) => void;
};

/** The `···` menu every task row offers: Organize and the date actions, plus screen specific ones. */
export function taskMenuItems(
  item: TodayItem,
  todayIso: string,
  { onOrganize, onChangeDate, onSetDate }: Handlers,
  extra: TaskMenuItem[] = [],
): TaskMenuItem[] {
  return [
    ...extra,
    { id: 'organize', label: 'Organize…', onSelect: () => onOrganize(item) },
    { id: 'due-today', label: 'Due today', onSelect: () => onChangeDate(item, todayIso) },
    { id: 'choose-date', label: 'Choose a date…', onSelect: () => onSetDate(item) },
    ...(item.feature.due_date
      ? [{ id: 'clear-date', label: 'Clear date', onSelect: () => onChangeDate(item, null) }]
      : []),
  ];
}

type Props = {
  item: TodayItem;
  /** The line under the title: project, date and notes of the screen. */
  secondary: string;
  overdue?: boolean;
  menu: TaskMenuItem[];
  /** What the circular checkbox does. Always completion: selecting rows is a separate action. */
  onComplete: (item: TodayItem) => void;
  selected?: boolean;
  /** Lets a screen restyle the row (Upcoming's agenda cards on Windows). */
  className?: string;
};

/**
 * One light task row (Figma 390:2 Windows, 390:8 Android): a circular completion control, the
 * title and its secondary line, and the `···` menu. No card, no border.
 */
export function TaskRow({
  item,
  secondary,
  overdue = false,
  menu,
  onComplete,
  selected,
  className,
}: Props) {
  const { feature } = item;
  return (
    <li
      className={[styles.row, selected ? styles.selected : '', className].filter(Boolean).join(' ')}
      data-selected={selected === undefined ? undefined : String(selected)}
    >
      <span className={styles.check} data-part="check">
        <CheckboxV2
          shape="circle"
          aria-label={`Complete ${feature.title}`}
          checked={false}
          onChange={() => onComplete(item)}
        />
      </span>
      <div className={styles.info} data-part="info">
        <Link
          className={styles.title}
          data-part="title"
          to={`/planning/${item.workspaceId}/${item.projectId}/features/${feature.id}`}
        >
          {feature.title}
        </Link>
        <span className={styles.secondary} data-part="secondary" data-overdue={overdue}>
          {secondary}
        </span>
      </div>
      <DropdownMenuV2
        aria-label={`Actions for ${feature.title}`}
        align="end"
        density="comfortable"
        items={menu}
        trigger={
          <button
            type="button"
            className={styles.actionsTrigger}
            data-part="actions"
            aria-label={`Actions for ${feature.title}`}
          >
            <span aria-hidden="true">···</span>
          </button>
        }
      />
    </li>
  );
}
