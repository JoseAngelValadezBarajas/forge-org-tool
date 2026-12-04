import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  formatLocalDate,
  useQuickCapture,
  useTaskActions,
  useTaskFeedback,
  useTodayData,
  type TodayItem,
} from '../today/index';
import { inboxItems, itemKey } from './inboxModel';
import { organizeMany, type BulkResult, type BulkValues } from './organizeMany';

/**
 * Inbox: what was captured and is not organized yet. State, effects and API calls live here;
 * the page only composes. The circle completes a task (as on Today); selecting tasks to organize
 * is a separate action from the row menu, so the two are never confused. The "Organize" button
 * works on the selection or, when nothing is selected, on everything pending.
 */
export function useInboxController() {
  const today = useTodayData();
  const { items, requestBootstrap } = today;
  const inboxProjectId = today.data?.target.project.id ?? null;
  const feedback = useTaskFeedback();
  const actions = useTaskActions(feedback);
  const capture = useQuickCapture(feedback);
  const navigate = useNavigate();
  const location = useLocation();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [bulkKeys, setBulkKeys] = useState<ReadonlySet<string> | null>(null);
  const bulkInFlight = useRef(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkProblems, setBulkProblems] = useState<string[]>([]);

  // New task hands over what it saved: shown once, then cleared from the history entry.
  const handedOver = (location.state as { notice?: unknown } | null)?.notice;
  const { setNotice } = feedback;
  useEffect(() => {
    if (typeof handedOver !== 'string') return;
    setNotice({ message: handedOver });
    navigate(location.pathname, { replace: true, state: null });
  }, [handedOver, location.pathname, navigate, setNotice]);

  // Inbox is also where a brand new workspace is first created, as on Today.
  useEffect(() => {
    requestBootstrap();
  }, [requestBootstrap]);

  const pending = useMemo(() => inboxItems(items, inboxProjectId), [items, inboxProjectId]);
  // Selecting never outlives the task being pending: completed or moved tasks drop out.
  const effectiveSelected = useMemo(() => {
    const live = new Set(pending.map(itemKey));
    return new Set([...selected].filter((key) => live.has(key)));
  }, [pending, selected]);
  const targets = pending.filter((item) => bulkKeys?.has(itemKey(item)));
  const loading = today.status === 'loading' || (today.status === 'ready' && !today.data);
  const error = feedback.error || (today.status === 'error' ? today.error : '');

  function toggleSelected(item: TodayItem) {
    setSelected((current) => {
      const next = new Set(current);
      const key = itemKey(item);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function runBulk(values: BulkValues) {
    if (bulkInFlight.current || targets.length === 0) return;
    bulkInFlight.current = true;
    setBulkSaving(true);
    setBulkProblems([]);
    const results: BulkResult[] = await organizeMany(
      targets,
      values,
      actions.projects,
      actions.replaceItem,
    );
    bulkInFlight.current = false;
    setBulkSaving(false);
    const failed = results.filter((result) => result.outcome === 'failed');
    const partial = results.filter((result) => result.outcome === 'moved-with-errors');
    const organized =
      results.filter((result) => result.outcome === 'organized').length + partial.length;
    const problems = [...partial, ...failed].map(
      (result) =>
        `“${result.item.feature.title}”: ${'message' in result ? result.message : 'Unable to organize the task.'}`,
    );
    // Whatever could not be organized stays selected, so one retry covers exactly those.
    const retryKeys = new Set(failed.map((result) => itemKey(result.item)));
    setSelected(retryKeys);
    if (problems.length === 0) {
      setBulkKeys(null);
      feedback.setNotice({
        message:
          organized === 0
            ? 'Nothing to change.'
            : `Organized ${organized} ${organized === 1 ? 'task' : 'tasks'}`,
      });
      return;
    }
    setBulkKeys(retryKeys);
    setBulkProblems(problems);
    feedback.setNotice({
      message: `Organized ${organized} of ${results.length}; ${problems.length} need attention.`,
    });
  }

  const todayIso = formatLocalDate(new Date());
  return {
    ...actions,
    loading,
    error,
    todayIso,
    pending,
    selectedKeys: effectiveSelected,
    selectedCount: effectiveSelected.size,
    toggleSelected,
    clearSelection: () => setSelected(new Set()),
    targets,
    inboxProjectId,
    text: capture.text,
    setText: capture.setText,
    saving: capture.saving,
    preview: capture.preview,
    submitCapture: capture.submit,
    captureRef: capture.inputRef,
    /** Shift+Enter: the typed line becomes the start of a full New task. */
    expandCapture: () => navigate('/inbox/new', { state: { draft: capture.text } }),
    notice: feedback.notice,
    dismissNotice: () => feedback.setNotice(null),
    bulkOpen: bulkKeys !== null,
    bulkSaving,
    bulkProblems,
    openBulk: () => {
      setBulkProblems([]);
      setBulkKeys(effectiveSelected.size ? effectiveSelected : new Set(pending.map(itemKey)));
    },
    closeBulk: () => {
      if (!bulkInFlight.current) setBulkKeys(null);
    },
    saveBulk: (values: BulkValues) => void runBulk(values),
    retry: () => {
      feedback.setError('');
      today.reload();
    },
  };
}
