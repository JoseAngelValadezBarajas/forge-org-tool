import { useEffect, useRef, type KeyboardEvent } from 'react';
import { FigmaIcon } from '../../design/figmaIcons';
import type { TodayItem } from '../today/index';
import {
  cellSummary,
  longDate,
  moveFocus,
  type CalendarDay,
  type CalendarKey,
} from './calendarModel';
import styles from './MonthlyCalendar.module.css';

type Props = {
  title: string;
  weekdays: string[];
  weekdayNames: string[];
  weeks: CalendarDay[][];
  tasks: Map<string, TodayItem[]>;
  todayIso: string;
  selected: string | null;
  focused: string;
  locale?: string;
  onSelect: (iso: string) => void;
  onFocusDay: (iso: string) => void;
  onStep: (delta: number) => void;
};

const KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

/**
 * The month of Figma 394:586 (75 x 62 days) and 394:848 (48 x 32 days) as an accessible date
 * grid: one tab stop, arrow keys between days, Page Up / Down between months (Shift for years).
 * Days of the neighbouring months complete the weeks and are real, selectable days.
 */
export function MonthlyCalendar({
  title,
  weekdays,
  weekdayNames,
  weeks,
  tasks,
  todayIso,
  selected,
  focused,
  locale,
  onSelect,
  onFocusDay,
  onStep,
}: Props) {
  const cells = useRef(new Map<string, HTMLButtonElement>());
  const moveFocusToCell = useRef(false);

  // After a key moved the focused day (maybe into another month), the new cell takes real focus.
  useEffect(() => {
    if (!moveFocusToCell.current) return;
    moveFocusToCell.current = false;
    cells.current.get(focused)?.focus();
  }, [focused, weeks]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!KEYS.has(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    moveFocusToCell.current = true;
    onFocusDay(moveFocus(focused, event.key as CalendarKey, event.shiftKey));
  }

  return (
    <section className={styles.calendar} aria-labelledby="calendar-title" data-testid="calendar">
      <div className={styles.controls}>
        <h2 id="calendar-title" className={styles.title} aria-live="polite">
          {title}
        </h2>
        <button
          type="button"
          className={styles.step}
          aria-label="Previous month"
          onClick={() => onStep(-1)}
        >
          <FigmaIcon name="ArrowLeft" size={24} />
        </button>
        <button
          type="button"
          className={styles.step}
          aria-label="Next month"
          onClick={() => onStep(1)}
        >
          <FigmaIcon name="ArrowRight" size={24} />
        </button>
      </div>
      {/* Focus lives on the day buttons (roving tabindex); their key events bubble to the grid. */}
      {/* eslint-disable-next-line jsx-a11y/interactive-supports-focus */}
      <div
        className={styles.grid}
        role="grid"
        aria-labelledby="calendar-title"
        onKeyDown={onKeyDown}
      >
        <div role="row" className={styles.weekdays}>
          {weekdays.map((initial, index) => (
            <div
              key={weekdayNames[index]}
              role="columnheader"
              aria-label={weekdayNames[index]}
              className={styles.weekday}
            >
              <span aria-hidden="true">{initial}</span>
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div role="row" className={styles.week} key={week[0].iso}>
            {week.map((cell) => {
              const dayTasks = tasks.get(cell.iso) ?? [];
              const summary = cellSummary(dayTasks);
              const isSelected = selected === cell.iso;
              const label = [
                longDate(cell.iso, locale),
                dayTasks.length > 0
                  ? `${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}`
                  : null,
              ]
                .filter(Boolean)
                .join(', ');
              return (
                <div
                  role="gridcell"
                  key={cell.iso}
                  aria-selected={isSelected}
                  className={styles.cell}
                >
                  <button
                    type="button"
                    ref={(node) => {
                      if (node) cells.current.set(cell.iso, node);
                      else cells.current.delete(cell.iso);
                    }}
                    className={styles.day}
                    data-has-tasks={dayTasks.length > 0}
                    data-outside={!cell.inMonth}
                    data-selected={isSelected}
                    aria-label={label}
                    aria-current={cell.iso === todayIso ? 'date' : undefined}
                    tabIndex={cell.iso === focused ? 0 : -1}
                    onClick={() => {
                      onFocusDay(cell.iso);
                      onSelect(cell.iso);
                    }}
                  >
                    <span className={styles.number} aria-hidden="true">
                      {cell.day}
                    </span>
                    <span className={styles.event} aria-hidden="true">
                      {summary}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
