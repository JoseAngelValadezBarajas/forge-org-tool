import { describe, expect, it } from 'vitest';
import type { Feature } from '@forge-org/api-client';
import { formatLocalDate, type TodayItem } from '../today/index';
import { capturedLabel, inboxItems, inboxSecondary } from './inboxModel';

const stamps = { created_at: '2026-12-01T12:00:00', updated_at: '2026-12-01T12:00:00' };

function item(id: string, project: string, overrides: Partial<Feature> = {}): TodayItem {
  return {
    projectId: project,
    projectName: project,
    workspaceId: 'w1',
    feature: {
      id,
      project_id: project,
      epic_id: null,
      title: id,
      priority: 'medium',
      status: 'backlog',
      kind: 'story',
      due_date: null,
      ...stamps,
      ...overrides,
    } as Feature,
  };
}

describe('Inbox membership', () => {
  it('holds open tasks of the Inbox project that have no Epic', () => {
    const items = [
      item('in', 'inbox'),
      item('with-epic', 'inbox', { epic_id: 'e1' }),
      item('done', 'inbox', { status: 'done' }),
      item('elsewhere', 'other'),
    ];
    expect(inboxItems(items, 'inbox').map((entry) => entry.feature.id)).toEqual(['in']);
  });

  it('keeps a task in the Inbox when only its date or priority changes', () => {
    const items = [item('dated', 'inbox', { due_date: '2026-12-10', priority: 'high' })];
    expect(inboxItems(items, 'inbox')).toHaveLength(1);
  });

  it('is empty when the Inbox project is unknown', () => {
    expect(inboxItems([item('a', 'inbox')], null)).toEqual([]);
  });
});

describe('captured labels', () => {
  const today = '2026-12-03';
  it.each([
    ['2026-12-03T09:00:00', 'Captured today'],
    ['2026-12-02T23:59:00', 'Captured yesterday'],
    ['2026-11-29T08:00:00', 'Captured Nov 29'],
  ])('labels %s as %s', (createdAt, expected) => {
    expect(capturedLabel(createdAt, today)).toBe(expected);
  });

  it('reads the local date of the timestamp, not the UTC one', () => {
    const created = new Date(2026, 11, 3, 23, 30).toISOString();
    expect(capturedLabel(created, formatLocalDate(new Date(2026, 11, 3)))).toBe('Captured today');
  });

  it('puts the place, the capture date and the due date on one line', () => {
    const line = inboxSecondary(item('a', 'inbox', { due_date: '2026-12-04' }), today);
    expect(line).toBe('No project · Captured Dec 1 · Tomorrow');
  });
});
