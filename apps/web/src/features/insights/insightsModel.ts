import {
  addDaysIso,
  entriesForView,
  formatLocalDate,
  isOpen,
  type TodayItem,
  type ViewContext,
} from '../today/index';
import { pendingReview } from '../review/index';

/**
 * What Insights measures, and where each number comes from.
 *
 * Current state (does NOT change with the period; the model keeps no history of past states):
 * - Bloqueadas   open work with at least one dependency that is not done (the Blocked view).
 * - En progreso  open work whose status is `in_progress`.
 * - En Verify    work whose status is `verify` (the same rule and number as Review).
 *
 * Over the period:
 * - Completadas  work with status `done` whose LAST UPDATE falls inside the period. The model has
 *   no completion date and no record of transitions, so this is an approximation: a done item
 *   edited later moves to the day of that edit, and an item reopened leaves the count. It is
 *   shown as "actualizadas como completadas", never as exact history.
 *
 * Periods, in the local time zone of the device, today included:
 * - week  the calendar week that contains today, Monday to Sunday (days after today count 0).
 * - 30d   the last 30 days: today and the 29 before it, in six intervals of five days.
 * A work item whose update date cannot be read is left out of the period and counted in `unknown`.
 */
export type InsightsPeriod = 'week' | '30d';

export type ActivityBucket = {
  id: string;
  /** Short label under the bar. */
  label: string;
  /** Spoken description of the bar. */
  title: string;
  from: string;
  to: string;
  value: number;
  /** The bar that contains today: the one drawn in the accent colour. */
  current: boolean;
};

export type Activity = {
  period: InsightsPeriod;
  from: string;
  to: string;
  buckets: ActivityBucket[];
  /** Sum of the bars. */
  total: number;
  unknown: number;
};

export type Snapshot = { blocked: number; inProgress: number; verify: number };

const WEEK_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const WEEK_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function parseIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Monday of the calendar week that contains `iso`. */
export function weekStart(iso: string): string {
  const day = (parseIso(iso).getDay() + 6) % 7;
  return addDaysIso(iso, -day);
}

export function localDay(timestamp: string): string | null {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : formatLocalDate(date);
}

function shortDate(iso: string): string {
  const date = parseIso(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function periodRange(
  period: InsightsPeriod,
  todayIso: string,
): { from: string; to: string } {
  if (period === 'week') {
    const from = weekStart(todayIso);
    return { from, to: addDaysIso(from, 6) };
  }
  return { from: addDaysIso(todayIso, -29), to: todayIso };
}

export function buildActivity(
  items: TodayItem[],
  period: InsightsPeriod,
  todayIso: string,
): Activity {
  const { from, to } = periodRange(period, todayIso);
  const size = period === 'week' ? 1 : 5;
  const count = period === 'week' ? 7 : 6;
  const buckets: ActivityBucket[] = Array.from({ length: count }, (_, index) => {
    const start = addDaysIso(from, index * size);
    const end = addDaysIso(start, size - 1);
    const label =
      period === 'week'
        ? WEEK_LABELS[index]
        : `${parseIso(start).getDate()}–${parseIso(end).getDate()}`;
    return {
      id: start,
      label,
      title:
        period === 'week'
          ? `${WEEK_NAMES[index]} ${shortDate(start)}`
          : `${shortDate(start)} – ${shortDate(end)}`,
      from: start,
      to: end,
      value: 0,
      current: todayIso >= start && todayIso <= end,
    };
  });
  let unknown = 0;
  for (const { feature } of items) {
    if (feature.status !== 'done') continue;
    const day = localDay(feature.updated_at);
    if (!day) {
      unknown += 1;
      continue;
    }
    const bucket = buckets.find((candidate) => day >= candidate.from && day <= candidate.to);
    if (bucket) bucket.value += 1;
  }
  const total = buckets.reduce((sum, bucket) => sum + bucket.value, 0);
  return { period, from, to, buckets, total, unknown };
}

export function snapshot(items: TodayItem[], context: ViewContext): Snapshot {
  return {
    blocked: entriesForView('blocked', items, context).length,
    inProgress: items.filter(({ feature }) => isOpen(feature) && feature.status === 'in_progress')
      .length,
    verify: pendingReview(items).length,
  };
}

/**
 * A bar's share of the largest bar of the period (0 to 1). The view turns it into a height with
 * the frame's full-bar height; an empty bar keeps a 2 px stub so the axis stays readable.
 */
export function barRatio(value: number, max: number): number {
  return value <= 0 || max <= 0 ? 0 : value / max;
}
