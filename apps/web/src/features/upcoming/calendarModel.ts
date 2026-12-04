import { addDaysIso, isOpen, type TodayItem } from '../today/index';

/**
 * Pure rules of the monthly calendar. Dates are local calendar days written `YYYY-MM-DD`, the
 * same form the tasks store, so no instant is ever converted through UTC.
 */
export type CalendarDay = {
  iso: string;
  day: number;
  /** False for the days of the previous or next month that complete the first and last week. */
  inMonth: boolean;
};

export type MonthRef = { year: number; month: number };

const pad = (value: number) => String(value).padStart(2, '0');

export function toIso(year: number, month: number, day: number): string {
  // Date handles overflow (day 0, month 12) so callers can step across months and years.
  const date = new Date(year, month, day);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseIso(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month: month - 1, day };
}

export function monthOf(iso: string): MonthRef {
  const { year, month } = parseIso(iso);
  return { year, month };
}

export function addMonths({ year, month }: MonthRef, delta: number): MonthRef {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function daysInMonth({ year, month }: MonthRef): number {
  return new Date(year, month + 1, 0).getDate();
}

/** Monday is 0 … Sunday is 6: the calendar starts its week on Monday. */
export function weekdayIndex(iso: string): number {
  const { year, month, day } = parseIso(iso);
  return (new Date(year, month, day).getDay() + 6) % 7;
}

/** The weeks of a month, Monday to Sunday, as many as the month needs (4 to 6). */
export function monthGrid(ref: MonthRef): CalendarDay[][] {
  const first = toIso(ref.year, ref.month, 1);
  const lead = weekdayIndex(first);
  const total = Math.ceil((lead + daysInMonth(ref)) / 7) * 7;
  const weeks: CalendarDay[][] = [];
  for (let index = 0; index < total; index += 1) {
    const iso = toIso(ref.year, ref.month, 1 - lead + index);
    const { month, day } = parseIso(iso);
    const cell: CalendarDay = { iso, day, inMonth: month === ref.month };
    if (index % 7 === 0) weeks.push([cell]);
    else weeks[weeks.length - 1].push(cell);
  }
  return weeks;
}

/** Open tasks with a date, by day. Completed work is not a commitment any more. */
export function tasksByDate(items: TodayItem[]): Map<string, TodayItem[]> {
  const byDate = new Map<string, TodayItem[]>();
  for (const item of items) {
    const due = item.feature.due_date;
    if (!due || !isOpen(item.feature)) continue;
    const list = byDate.get(due) ?? [];
    list.push(item);
    byDate.set(due, list);
  }
  for (const list of byDate.values()) {
    list.sort((a, b) => a.feature.title.localeCompare(b.feature.title));
  }
  return byDate;
}

/** What a day shows in its cell: the only task, or how many there are. */
export function cellSummary(tasks: TodayItem[]): string {
  if (tasks.length === 0) return '';
  if (tasks.length === 1) return tasks[0].feature.title;
  return `${tasks.length} tasks`;
}

/** The next dated work after today, soonest first: the panel under or beside the calendar. */
export function upcomingAgenda(
  byDate: Map<string, TodayItem[]>,
  todayIso: string,
  horizonDays: number,
): TodayItem[] {
  const last = addDaysIso(todayIso, horizonDays);
  return [...byDate.entries()]
    .filter(([iso]) => iso > todayIso && iso <= last)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .flatMap(([, list]) => list);
}

export type CalendarKey =
  'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'PageUp' | 'PageDown';

/** Where the keyboard moves the focused day, as in the ARIA date grid pattern. */
export function moveFocus(iso: string, key: CalendarKey, shift = false): string {
  const { year, month, day } = parseIso(iso);
  switch (key) {
    case 'ArrowLeft':
      return addDaysIso(iso, -1);
    case 'ArrowRight':
      return addDaysIso(iso, 1);
    case 'ArrowUp':
      return addDaysIso(iso, -7);
    case 'ArrowDown':
      return addDaysIso(iso, 7);
    case 'Home':
      return addDaysIso(iso, -weekdayIndex(iso));
    case 'End':
      return addDaysIso(iso, 6 - weekdayIndex(iso));
    case 'PageUp':
    case 'PageDown': {
      const step = (key === 'PageUp' ? -1 : 1) * (shift ? 12 : 1);
      const target = addMonths({ year, month }, step);
      // Keep the day of the month, clamped to the shorter month (31 Jan + 1 month = 28/29 Feb).
      return toIso(target.year, target.month, Math.min(day, daysInMonth(target)));
    }
  }
}

const SPANISH_INITIALS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** Monday to Sunday initials. Spanish uses its own convention (X for miércoles). */
export function weekdayInitials(locale?: string): string[] {
  const language = (
    locale ?? (typeof navigator === 'undefined' ? 'en' : navigator.language)
  ).toLowerCase();
  if (language.startsWith('es')) return SPANISH_INITIALS;
  const format = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
  // 2026-12-07 is a Monday.
  return Array.from({ length: 7 }, (_, index) => format.format(new Date(2026, 11, 7 + index)));
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

/** "December 2026" / "Diciembre 2026". */
export function monthTitle({ year, month }: MonthRef, locale?: string): string {
  const name = new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(year, month, 1));
  return `${capitalize(name)} ${year}`;
}

/** "Fri, Dec 4" / "vie, 4 dic": the heading of a chosen day. */
export function dayTitle(iso: string, locale?: string): string {
  const { year, month, day } = parseIso(iso);
  return new Date(year, month, day).toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

/** "4 dic" / "Dec 4": the short date in an agenda line. */
export function shortDate(iso: string, locale?: string): string {
  const { year, month, day } = parseIso(iso);
  return new Date(year, month, day).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
}

/** The full date a screen reader reads for a day. */
export function longDate(iso: string, locale?: string): string {
  const { year, month, day } = parseIso(iso);
  return new Date(year, month, day).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
