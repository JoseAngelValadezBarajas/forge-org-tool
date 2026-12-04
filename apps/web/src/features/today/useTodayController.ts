import { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatLocalDate } from './quickCapture';
import { INBOX_NAME } from './todayData';
import { useTodayData } from './TodayDataProvider';
import { updateTaskFeature } from './organizeApply';
import { useQuickCapture } from './useQuickCapture';
import { useTaskActions, useTaskFeedback } from './useTaskActions';
import {
  entriesForView,
  isViewId,
  viewCounts,
  type TodayView,
  type ViewContext,
} from './viewsModel';
import { attentionCount, dailyProgress, focusSections, groupTodayItems } from './todayModel';

/** Views that have their own screen now; the Today menu navigates to them. */
const VIEW_ROUTES: Partial<Record<TodayView, string>> = {
  unorganized: '/inbox',
  upcoming: '/upcoming',
};

/**
 * Today is the default landing page: one line to capture a task, one list of what is due.
 * The workspace and the Inbox project it writes to are created on first use, so a new user never
 * has to set up structure before writing the first task.
 */
export function useTodayController() {
  const today = useTodayData();
  const { items, requestBootstrap } = today;
  const target = today.data?.target ?? null;
  const projectCount = today.data?.projectCount ?? 0;
  const dependencies = useMemo(() => today.data?.dependencies ?? [], [today.data]);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const feedback = useTaskFeedback();
  const actions = useTaskActions(feedback);
  const capture = useQuickCapture(feedback);
  const { setError } = feedback;
  const { inputRef } = capture;

  const todayIso = formatLocalDate(new Date());
  const groups = useMemo(() => groupTodayItems(items, todayIso), [items, todayIso]);
  const sections = useMemo(() => focusSections(items, todayIso), [items, todayIso]);
  const progress = useMemo(
    () => dailyProgress(items, sections, todayIso),
    [items, sections, todayIso],
  );
  const requestedView = searchParams.get('view');
  const view: TodayView = isViewId(requestedView) ? requestedView : 'due';
  const viewContext: ViewContext = useMemo(
    () => ({ todayIso, dependencies, inboxProjectId: target?.project.id ?? null }),
    [todayIso, dependencies, target],
  );
  const entries = useMemo(
    () => (view === 'due' ? [] : entriesForView(view, items, viewContext)),
    [view, items, viewContext],
  );
  const counts = useMemo(
    () => viewCounts(items, viewContext, attentionCount(groups)),
    [items, viewContext, groups],
  );

  // Today is where the first workspace and Inbox are created, on first use.
  useEffect(() => {
    requestBootstrap();
  }, [requestBootstrap]);
  const loading = today.status === 'loading' || (today.status === 'ready' && !today.data);
  const error = feedback.error || (today.status === 'error' ? today.error : '');

  // "n" jumps to the capture field from anywhere on the page, as in most task apps.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'n' || event.metaKey || event.ctrlKey || event.altKey) return;
      const element = event.target as HTMLElement | null;
      if (element && /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName)) return;
      if (element?.isContentEditable) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inputRef]);

  async function moveOverdueToToday() {
    setError('');
    const overdue = groups.overdue;
    try {
      const updated = await Promise.all(
        overdue.map((item) => updateTaskFeature(item, { due_date: todayIso })),
      );
      overdue.forEach((item, index) =>
        actions.replaceItem(item, { ...item, feature: updated[index] }),
      );
      feedback.setNotice({ message: `Moved ${overdue.length} overdue to today` });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to move the overdue tasks.');
    }
  }

  return {
    ...actions,
    loading,
    error,
    text: capture.text,
    setText: capture.setText,
    saving: capture.saving,
    preview: capture.preview,
    submitCapture: capture.submit,
    sections,
    progress,
    todayIso,
    attention: attentionCount(groups),
    openCount: items.filter((item) => item.feature.status !== 'done').length,
    showProject: projectCount > 1,
    inboxName: target?.project.name ?? INBOX_NAME,
    notice: feedback.notice,
    dismissNotice: () => feedback.setNotice(null),
    captureRef: inputRef,
    view,
    entries,
    counts,
    setView: (next: TodayView) => {
      const route = VIEW_ROUTES[next];
      if (route) navigate(route);
      else setSearchParams(next === 'due' ? {} : { view: next }, { replace: true });
    },
    /** The capture floating action and the "n" shortcut share the one capture field. */
    focusCapture: () => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView?.({ block: 'center' });
    },
    moveOverdueToToday: () => void moveOverdueToToday(),
    retry: () => {
      setError('');
      today.reload();
    },
  };
}
