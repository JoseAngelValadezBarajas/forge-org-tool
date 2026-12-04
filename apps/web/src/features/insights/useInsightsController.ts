import { useMemo, useState } from 'react';
import { formatLocalDate, useFreshToday } from '../today/index';
import { buildActivity, snapshot, type InsightsPeriod } from './insightsModel';

/** Insights: derives every number from the workspace data already loaded. No extra reads. */
export function useInsightsController() {
  const { today, loading } = useFreshToday();
  const [period, setPeriod] = useState<InsightsPeriod>('week');
  const todayIso = formatLocalDate(new Date());
  const { items } = today;
  const dependencies = today.data?.dependencies;
  const inboxProjectId = today.data?.target.project.id ?? null;

  const activity = useMemo(() => buildActivity(items, period, todayIso), [items, period, todayIso]);
  const state = useMemo(
    () => snapshot(items, { todayIso, dependencies: dependencies ?? [], inboxProjectId }),
    [items, todayIso, dependencies, inboxProjectId],
  );
  const completedTotal = useMemo(
    () => buildActivity(items, period, todayIso).total,
    [items, period, todayIso],
  );

  return {
    loading,
    error: today.status === 'error' ? today.error : '',
    retry: today.reload,
    period,
    setPeriod,
    workspaceName: today.data?.workspaceName ?? '',
    activity,
    state,
    completed: completedTotal,
    max: Math.max(0, ...activity.buckets.map((bucket) => bucket.value)),
  };
}
