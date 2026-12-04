import { useEffect, useMemo, useState } from 'react';
import { organizationApi } from '@forge-org/api-client';
import { useFreshToday, type TodayItem } from '../today/index';
import {
  completedReview,
  filterByProject,
  pendingReview,
  summarizeCriteria,
  type CriteriaSummary,
  type ReviewTab,
} from './reviewModel';

/** Review: state, effects and API reads. The page only composes. */
export function useReviewController() {
  const { today, loading } = useFreshToday();
  const [tab, setTab] = useState<ReviewTab>('pending');
  const [projectId, setProjectId] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  // undefined: not read yet; null: the read failed. Keyed by work item id.
  const [criteria, setCriteria] = useState<Record<string, CriteriaSummary | null>>({});

  const pendingAll = useMemo(() => pendingReview(today.items), [today.items]);
  const completedAll = useMemo(() => completedReview(today.items), [today.items]);
  const projects = today.data?.projects ?? [];
  // A project that disappeared (archived, workspace switched) no longer filters anything.
  const activeProject = projects.some((project) => project.id === projectId) ? projectId : '';
  const pending = useMemo(
    () => filterByProject(pendingAll, activeProject),
    [pendingAll, activeProject],
  );
  const completed = useMemo(
    () => filterByProject(completedAll, activeProject),
    [completedAll, activeProject],
  );
  const visible = tab === 'pending' ? pending : completed;

  // Criteria of the listed items only: a handful of reads, never every item of the workspace.
  // They are read again whenever the list is (a criterion may have been marked elsewhere); what is
  // already shown stays until the new answer arrives.
  useEffect(() => {
    let current = true;
    for (const item of visible) {
      void organizationApi
        .listCriteria(item.workspaceId, item.projectId, item.feature.id)
        .then((list) => summarizeCriteria(list))
        .catch(() => null)
        .then((summary) => {
          if (current) setCriteria((known) => ({ ...known, [item.feature.id]: summary }));
        });
    }
    return () => {
      current = false;
    };
  }, [visible]);

  return {
    loading,
    error: today.status === 'error' ? today.error : '',
    retry: today.reload,
    tab,
    setTab,
    projects,
    projectId: activeProject,
    setProjectId,
    filtersOpen,
    toggleFilters: () => setFiltersOpen((open) => !open),
    pendingCount: pending.length,
    completedCount: completed.length,
    visible,
    criteriaFor: (item: TodayItem) => criteria[item.feature.id],
    detailPath: (item: TodayItem) =>
      `/planning/${item.workspaceId}/${item.projectId}/features/${item.feature.id}`,
  };
}
