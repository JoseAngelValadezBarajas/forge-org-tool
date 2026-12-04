import { useEffect, useMemo, useState } from 'react';
import {
  formatLocalDate,
  UPCOMING_DAYS,
  useTaskActions,
  useTaskFeedback,
  useTodayData,
  type TodayItem,
} from '../today/index';
import {
  addMonths,
  monthGrid,
  monthOf,
  monthTitle,
  tasksByDate,
  toIso,
  upcomingAgenda,
  weekdayInitials,
  parseIso,
  daysInMonth,
  type MonthRef,
} from './calendarModel';

const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

/**
 * Upcoming: a month of the user's dated work and the days ahead. Every day reads the real due
 * dates of the whole workspace (never only the next fortnight), in local calendar days. Completing
 * or rescheduling goes through the shared task actions, so the month, the agenda and the counters
 * change together without a reload.
 */
export function useUpcomingController() {
  const today = useTodayData();
  const { items, requestBootstrap } = today;
  const feedback = useTaskFeedback();
  const actions = useTaskActions(feedback);
  const todayIso = formatLocalDate(new Date());
  const [month, setMonth] = useState<MonthRef>(() => monthOf(todayIso));
  const [selected, setSelected] = useState<string | null>(null);
  const [focused, setFocused] = useState(todayIso);

  useEffect(() => {
    requestBootstrap();
  }, [requestBootstrap]);

  const byDate = useMemo(() => tasksByDate(items), [items]);
  const weeks = useMemo(() => monthGrid(month), [month]);
  const agenda = useMemo(() => upcomingAgenda(byDate, todayIso, UPCOMING_DAYS), [byDate, todayIso]);
  const dayTasks: TodayItem[] = selected ? (byDate.get(selected) ?? []) : [];
  const loading = today.status === 'loading' || (today.status === 'ready' && !today.data);
  const error = feedback.error || (today.status === 'error' ? today.error : '');
  const locale = typeof navigator === 'undefined' ? undefined : navigator.language;

  /** The focused day follows the keyboard, and the month follows the focused day. */
  function focusDay(iso: string) {
    setFocused(iso);
    const target = monthOf(iso);
    if (target.year !== month.year || target.month !== month.month) setMonth(target);
  }

  function step(delta: number) {
    const target = addMonths(month, delta);
    setMonth(target);
    // The tab stop stays on the same day of the month, clamped to the shorter month.
    const day = Math.min(parseIso(focused).day, daysInMonth(target));
    setFocused(toIso(target.year, target.month, day));
  }

  return {
    ...actions,
    loading,
    error,
    todayIso,
    locale,
    title: monthTitle(month, locale),
    weekdays: weekdayInitials(locale),
    weekdayNames: WEEKDAY_NAMES,
    weeks,
    byDate,
    selected,
    focused,
    select: (iso: string) => setSelected((current) => (current === iso ? null : iso)),
    clearSelection: () => setSelected(null),
    focusDay,
    step,
    agenda,
    dayTasks,
    notice: feedback.notice,
    dismissNotice: () => feedback.setNotice(null),
    retry: () => {
      feedback.setError('');
      today.reload();
    },
  };
}
