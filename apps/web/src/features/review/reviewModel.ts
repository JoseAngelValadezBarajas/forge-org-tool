import type { Criterion } from '@forge-org/api-client';
import { entriesForView, formatLocalDate, type TodayItem } from '../today/index';

/**
 * Review semantics (the rules, as the current model defines them):
 *
 * - Pending: open work items of the active workspace whose status is `verify`. The same rule as
 *   the Verify view and the Review counter in the shell, so the numbers always agree.
 * - Completed: work items whose status is `done`. The model keeps no independent record of who
 *   verified what or when, so this is "completed", never "verified": it makes no claim that a
 *   person or a test certified the work.
 * - Criteria are marked by hand (`satisfied`); marking one is a note, not an automated check.
 */
export type ReviewTab = 'pending' | 'completed';

/** How many completed items the page lists: the most recently updated ones. */
export const COMPLETED_LIMIT = 20;

/** Most recently updated first: what just arrived in Verify is at the top. */
const newestFirst = (a: TodayItem, b: TodayItem) =>
  a.feature.updated_at < b.feature.updated_at
    ? 1
    : a.feature.updated_at > b.feature.updated_at
      ? -1
      : 0;

export function pendingReview(items: TodayItem[]): TodayItem[] {
  return entriesForView('verify', items, {
    todayIso: formatLocalDate(new Date()),
    dependencies: [],
    inboxProjectId: null,
  })
    .map(({ item }) => item)
    .sort(newestFirst);
}

export function completedReview(items: TodayItem[]): TodayItem[] {
  return items
    .filter(({ feature }) => feature.status === 'done')
    .sort(newestFirst)
    .slice(0, COMPLETED_LIMIT);
}

export function filterByProject(items: TodayItem[], projectId: string): TodayItem[] {
  return projectId ? items.filter((item) => item.projectId === projectId) : items;
}

/** `US-1A2B3C4D`: the stored id prefix with the kind (the model has no sequential key). */
export function workItemKey(item: TodayItem): string {
  return `${item.feature.kind === 'bug' ? 'BUG' : 'US'}-${item.feature.id.slice(0, 8).toUpperCase()}`;
}

export type CriteriaSummary = { satisfied: number; total: number };

export function summarizeCriteria(criteria: Criterion[]): CriteriaSummary {
  return {
    satisfied: criteria.filter((criterion) => criterion.satisfied).length,
    total: criteria.length,
  };
}

export function criteriaText(summary: CriteriaSummary | null | undefined): string {
  if (summary === undefined) return 'Cargando criterios…';
  if (summary === null) return 'Criterios no disponibles';
  if (summary.total === 0) return 'Sin criterios de aceptación';
  return `${summary.satisfied} de ${summary.total} criterios marcados`;
}
