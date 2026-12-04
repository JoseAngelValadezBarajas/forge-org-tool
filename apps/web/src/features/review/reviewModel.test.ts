import { describe, expect, it } from 'vitest';
import type { Feature } from '@forge-org/api-client';
import type { TodayItem } from '../today/index';
import {
  COMPLETED_LIMIT,
  completedReview,
  criteriaText,
  filterByProject,
  pendingReview,
  summarizeCriteria,
  workItemKey,
} from './reviewModel';

function item(
  id: string,
  status: string,
  projectId = 'p1',
  updated = '2026-01-01T00:00:00Z',
  kind = 'story',
): TodayItem {
  return {
    workspaceId: 'w',
    projectId,
    projectName: projectId,
    feature: {
      id,
      status,
      kind,
      title: id,
      updated_at: updated,
      created_at: updated,
    } as unknown as Feature,
  };
}

describe('review model', () => {
  it('lists only open work in verify as pending', () => {
    const items = [
      item('a', 'verify'),
      item('b', 'in_progress'),
      item('c', 'done'),
      item('d', 'verify'),
    ];
    expect(pendingReview(items).map((entry) => entry.feature.id)).toEqual(['a', 'd']);
  });

  it('lists done work as completed, newest first and limited', () => {
    const many = Array.from({ length: COMPLETED_LIMIT + 5 }, (_, index) =>
      item(`d${index}`, 'done', 'p1', `2026-01-${String(index + 1).padStart(2, '0')}T00:00:00Z`),
    );
    const completed = completedReview([item('open', 'verify'), ...many]);
    expect(completed).toHaveLength(COMPLETED_LIMIT);
    expect(completed[0].feature.id).toBe(`d${COMPLETED_LIMIT + 4}`);
  });

  it('filters by project and keeps everything without one', () => {
    const items = [item('a', 'verify', 'p1'), item('b', 'verify', 'p2')];
    expect(filterByProject(items, 'p2')).toHaveLength(1);
    expect(filterByProject(items, '')).toHaveLength(2);
  });

  it('names a work item by kind and stored id', () => {
    expect(workItemKey(item('abcdef1234', 'verify'))).toBe('US-ABCDEF12');
    expect(workItemKey(item('abcdef1234', 'verify', 'p1', '', 'bug'))).toBe('BUG-ABCDEF12');
  });

  it('counts marked criteria without claiming verification', () => {
    expect(
      summarizeCriteria([{ satisfied: true }, { satisfied: false }, { satisfied: true }] as never),
    ).toEqual({
      satisfied: 2,
      total: 3,
    });
    expect(criteriaText({ satisfied: 2, total: 3 })).toBe('2 de 3 criterios marcados');
    expect(criteriaText({ satisfied: 0, total: 0 })).toBe('Sin criterios de aceptación');
    expect(criteriaText(null)).toBe('Criterios no disponibles');
    expect(criteriaText(undefined)).toBe('Cargando criterios…');
  });
});
