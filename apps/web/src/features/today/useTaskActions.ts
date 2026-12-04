import { useCallback, useMemo, useState } from 'react';
import type { Epic, Project } from '@forge-org/api-client';
import { planOrganize, tagsProblem, type OrganizeValues } from './organize';
import { applyOrganizePlan, PartialOrganizeError, updateTaskFeature } from './organizeApply';
import { useTodayData } from './TodayDataProvider';
import type { TodayItem } from './todayModel';

export type TaskNotice = { message: string; undo?: { item: TodayItem } };

/** The message and error line every task screen shows after something happens. */
export function useTaskFeedback() {
  const [notice, setNotice] = useState<TaskNotice | null>(null);
  const [error, setError] = useState('');
  return { notice, setNotice, error, setError };
}
export type TaskFeedback = ReturnType<typeof useTaskFeedback>;

/** Same item in the shared list: matched by work item and project, as when it was loaded. */
function sameItem(a: TodayItem, b: TodayItem) {
  return a.feature.id === b.feature.id && a.projectId === b.projectId;
}

/**
 * Task operations shared by Today, Inbox and Upcoming: complete and undo, set or clear a date,
 * organize. Every change goes to the API first and then updates the one shared list, so the
 * counters and every screen stay in step without a second load.
 */
export function useTaskActions(feedback: TaskFeedback) {
  const { setItems, data } = useTodayData();
  const { setNotice, setError } = feedback;
  const projects = useMemo<Project[]>(() => data?.projects ?? [], [data]);
  const epicsByProject = useMemo<Record<string, Epic[]>>(() => data?.epicsByProject ?? {}, [data]);
  const [organizing, setOrganizing] = useState<TodayItem | null>(null);
  const [organizeError, setOrganizeError] = useState('');
  const [organizeSaving, setOrganizeSaving] = useState(false);
  const [dateTarget, setDateTarget] = useState<TodayItem | null>(null);

  const replaceItem = useCallback(
    (previous: TodayItem, next: TodayItem) =>
      setItems((existing) =>
        existing.map((candidate) => (sameItem(candidate, previous) ? next : candidate)),
      ),
    [setItems],
  );

  const replaceFeature = useCallback(
    (item: TodayItem, feature: TodayItem['feature']) => replaceItem(item, { ...item, feature }),
    [replaceItem],
  );

  const setStatus = useCallback(
    async (item: TodayItem, status: 'done' | 'backlog') => {
      setError('');
      try {
        replaceFeature(item, await updateTaskFeature(item, { status }));
        setNotice(
          status === 'done'
            ? { message: `Completed “${item.feature.title}”`, undo: { item } }
            : null,
        );
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Unable to update the task.');
      }
    },
    [replaceFeature, setError, setNotice],
  );

  const changeDueDate = useCallback(
    async (item: TodayItem, dueDate: string | null) => {
      setError('');
      try {
        replaceFeature(item, await updateTaskFeature(item, { due_date: dueDate }));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Unable to change the date.');
      }
    },
    [replaceFeature, setError],
  );

  /** Applies the Organize dialog: an optional move first, then the remaining field changes. */
  const saveOrganize = useCallback(
    async (item: TodayItem, values: OrganizeValues) => {
      const problem = tagsProblem(values.tags);
      if (problem) {
        setOrganizeError(problem);
        return;
      }
      const plan = planOrganize(item, values);
      if (!plan.move && !plan.update) {
        setOrganizing(null);
        return;
      }
      setOrganizeSaving(true);
      setOrganizeError('');
      try {
        await applyOrganizePlan(item, plan, projects, replaceItem);
        setOrganizing(null);
        setNotice({ message: `Organized “${item.feature.title}”` });
      } catch (cause) {
        // A move that already happened is real: say so instead of implying nothing changed.
        if (cause instanceof PartialOrganizeError) {
          setOrganizeError(cause.message);
          setOrganizing(cause.current);
        } else {
          setOrganizeError(cause instanceof Error ? cause.message : 'Unable to organize the task.');
        }
      } finally {
        setOrganizeSaving(false);
      }
    },
    [projects, replaceItem, setNotice],
  );

  return {
    projects,
    epicsByProject,
    replaceItem,
    complete: (item: TodayItem) => void setStatus(item, 'done'),
    undoCompletion: (item: TodayItem) => void setStatus(item, 'backlog'),
    changeDueDate: (item: TodayItem, dueDate: string | null) => void changeDueDate(item, dueDate),
    dateTarget,
    openDateDialog: (item: TodayItem) => setDateTarget(item),
    closeDateDialog: () => setDateTarget(null),
    saveDate: (item: TodayItem, dueDate: string | null) => {
      setDateTarget(null);
      void changeDueDate(item, dueDate);
    },
    organizing,
    organizeError,
    organizeSaving,
    openOrganize: (item: TodayItem) => {
      setOrganizeError('');
      setOrganizing(item);
    },
    closeOrganize: () => setOrganizing(null),
    saveOrganize: (item: TodayItem, values: OrganizeValues) => void saveOrganize(item, values),
  };
}
export type TaskActions = ReturnType<typeof useTaskActions>;
