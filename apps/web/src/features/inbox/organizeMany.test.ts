import { afterEach, describe, expect, it, vi } from 'vitest';
import { organizationApi, type Feature, type Project } from '@forge-org/api-client';
import type { TodayItem } from '../today/index';
import { KEEP_DATES, organizeMany, planBulk, type BulkValues } from './organizeMany';

const stamps = { created_at: '2026-12-01T12:00:00Z', updated_at: '2026-12-01T12:00:00Z' };
const projects = [
  { id: 'inbox', name: 'Inbox' },
  { id: 'forge', name: 'Forge' },
] as Project[];

function item(id: string, overrides: Partial<Feature> = {}): TodayItem {
  return {
    projectId: 'inbox',
    projectName: 'Inbox',
    workspaceId: 'w1',
    feature: {
      id,
      project_id: 'inbox',
      epic_id: null,
      title: id,
      priority: 'medium',
      status: 'backlog',
      kind: 'story',
      due_date: null,
      tags: [],
      ...stamps,
      ...overrides,
    } as Feature,
  };
}

const none: BulkValues = { projectId: '', epicId: '', priority: '', date: KEEP_DATES };

afterEach(() => vi.restoreAllMocks());

describe('planBulk', () => {
  it('changes nothing when nothing was chosen', () => {
    expect(planBulk(item('a'), none)).toEqual({ move: null, update: null });
  });

  it('moves to the chosen project with the chosen Epic', () => {
    expect(planBulk(item('a'), { ...none, projectId: 'forge', epicId: 'e1' }).move).toEqual({
      projectId: 'forge',
      epicId: 'e1',
    });
  });

  it('assigns an Epic inside the Inbox project without moving', () => {
    expect(planBulk(item('a'), { ...none, epicId: 'e1' })).toEqual({
      move: null,
      update: { epic_id: 'e1' },
    });
  });

  it('sets, keeps and clears dates', () => {
    const dated = item('a', { due_date: '2026-12-10' });
    expect(planBulk(dated, { ...none, date: { mode: 'set', value: '2026-12-12' } }).update).toEqual(
      { due_date: '2026-12-12' },
    );
    expect(planBulk(dated, { ...none, date: { mode: 'clear' } }).update).toEqual({
      due_date: null,
    });
    expect(planBulk(dated, { ...none, date: { mode: 'set', value: '2026-12-10' } }).update).toBe(
      null,
    );
  });

  it('applies a priority only where it differs', () => {
    expect(planBulk(item('a'), { ...none, priority: 'high' }).update).toEqual({
      priority: 'high',
    });
    expect(planBulk(item('b', { priority: 'high' }), { ...none, priority: 'high' }).update).toBe(
      null,
    );
  });
});

describe('organizeMany', () => {
  it('reports every result and never loses a task that failed', async () => {
    const moveFeature = vi
      .spyOn(organizationApi, 'moveFeature')
      .mockImplementation(async (_w, _p, featureId) => {
        if (featureId === 'bad') throw new Error('Dependencies block the move');
        return { ...item(String(featureId)).feature, project_id: 'forge' } as Feature;
      });
    const steps: string[] = [];
    const results = await organizeMany(
      [item('a'), item('bad'), item('c')],
      { ...none, projectId: 'forge' },
      projects,
      (_previous, next) => steps.push(next.feature.id),
    );
    expect(moveFeature).toHaveBeenCalledTimes(3);
    expect(results.map((result) => result.outcome)).toEqual(['organized', 'failed', 'organized']);
    expect(results[1]).toMatchObject({ outcome: 'failed', message: 'Dependencies block the move' });
    expect(steps).toEqual(['a', 'c']);
  });

  it('flags a task that moved but could not take the other changes', async () => {
    vi.spyOn(organizationApi, 'moveFeature').mockResolvedValue({
      ...item('a').feature,
      project_id: 'forge',
    } as Feature);
    vi.spyOn(organizationApi, 'updateFeature').mockRejectedValue(new Error('Storage unavailable'));
    const [result] = await organizeMany(
      [item('a')],
      { ...none, projectId: 'forge', priority: 'high' },
      projects,
      () => undefined,
    );
    expect(result).toMatchObject({ outcome: 'moved-with-errors' });
    expect(result.outcome === 'moved-with-errors' && result.next.projectId).toBe('forge');
  });

  it('skips tasks that already match', async () => {
    const update = vi.spyOn(organizationApi, 'updateFeature');
    const results = await organizeMany([item('a')], none, projects, () => undefined);
    expect(results).toEqual([{ item: item('a'), outcome: 'unchanged' }]);
    expect(update).not.toHaveBeenCalled();
  });
});
