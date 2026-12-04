import { describe, expect, it } from 'vitest';
import type { Feature } from '@forge-org/api-client';
import {
  addDaysIso,
  attentionCount,
  dailyProgress,
  dueLabel,
  focusSectionFor,
  focusSections,
  groupTodayItems,
  sectionFor,
  type TodayItem,
} from './todayModel';

const TODAY = '2026-11-19';

function item(overrides: Partial<Feature> & { id: string }): TodayItem {
  const feature = {
    project_id: 'p1',
    epic_id: null,
    title: overrides.id,
    description: null,
    goal: null,
    priority: 'medium',
    status: 'backlog',
    kind: 'story',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    due_date: null,
    ...overrides,
  } as Feature;
  return { feature, workspaceId: 'w1', projectId: 'p1', projectName: 'Inbox' };
}

describe('sectionFor', () => {
  it.each([
    [null, 'nodate'],
    ['2026-11-18', 'overdue'],
    ['2026-11-19', 'today'],
    ['2026-11-20', 'week'],
    ['2026-11-26', 'week'],
    ['2026-11-27', 'later'],
  ])('puts %s in %s', (due, expected) => {
    expect(sectionFor(due, TODAY)).toBe(expected);
  });
});

describe('groupTodayItems', () => {
  it('hides finished work and groups the rest by urgency', () => {
    const groups = groupTodayItems(
      [
        item({ id: 'late', due_date: '2026-11-10' }),
        item({ id: 'now', due_date: TODAY }),
        item({ id: 'soon', due_date: '2026-11-22' }),
        item({ id: 'far', due_date: '2027-01-01' }),
        item({ id: 'someday' }),
        item({ id: 'finished', due_date: TODAY, status: 'done' }),
      ],
      TODAY,
    );
    expect(groups.overdue.map((i) => i.feature.id)).toEqual(['late']);
    expect(groups.today.map((i) => i.feature.id)).toEqual(['now']);
    expect(groups.week.map((i) => i.feature.id)).toEqual(['soon']);
    expect(groups.later.map((i) => i.feature.id)).toEqual(['far']);
    expect(groups.nodate.map((i) => i.feature.id)).toEqual(['someday']);
    expect(attentionCount(groups)).toBe(2);
  });

  it('orders by date, then priority, then creation time', () => {
    const groups = groupTodayItems(
      [
        item({ id: 'b-low', due_date: '2026-11-21', priority: 'low' }),
        item({ id: 'a-first', due_date: '2026-11-20', priority: 'low' }),
        item({ id: 'b-critical', due_date: '2026-11-21', priority: 'critical' }),
        item({
          id: 'b-low-older',
          due_date: '2026-11-21',
          priority: 'low',
          created_at: '2026-10-01T00:00:00Z',
        }),
      ],
      TODAY,
    );
    expect(groups.week.map((i) => i.feature.id)).toEqual([
      'a-first',
      'b-critical',
      'b-low-older',
      'b-low',
    ]);
  });
});

describe('dueLabel', () => {
  it.each([
    [null, 'No date'],
    ['2026-11-19', 'Today'],
    ['2026-11-20', 'Tomorrow'],
    ['2026-11-18', 'Yesterday'],
    ['2026-11-15', '4 days overdue'],
    ['2026-11-22', 'Sun'],
    ['2026-12-24', 'Dec 24'],
  ])('labels %s as %s', (due, expected) => {
    expect(dueLabel(due, TODAY)).toBe(expected);
  });
});

describe('addDaysIso', () => {
  it('crosses month and year boundaries', () => {
    expect(addDaysIso('2026-12-30', 3)).toBe('2027-01-02');
  });
});

describe('focus sections (Today presentation)', () => {
  const today = '2026-12-03';
  const make = (id: string, over: Partial<Feature>): TodayItem => ({
    workspaceId: 'w',
    projectId: 'p',
    projectName: 'P',
    feature: {
      id,
      title: id,
      status: 'backlog',
      priority: 'medium',
      due_date: null,
      created_at: '2026-12-01T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
      ...over,
    } as Feature,
  });

  it('puts each open item in exactly one section, overdue before in progress before dates', () => {
    const items = [
      make('overdue-progress', { status: 'in_progress', due_date: '2026-12-01' }),
      make('progress-today', { status: 'in_progress', due_date: today }),
      make('progress-nodate', { status: 'in_progress' }),
      make('today', { due_date: today }),
      make('week', { due_date: '2026-12-08' }),
      make('later', { due_date: '2027-02-01' }),
      make('nodate', {}),
      make('done', { status: 'done', due_date: today }),
    ];
    const sections = focusSections(items, today);
    expect(sections.overdue.map((i) => i.feature.id)).toEqual(['overdue-progress']);
    expect(sections.progress.map((i) => i.feature.id).sort()).toEqual([
      'progress-nodate',
      'progress-today',
    ]);
    expect(sections.today.map((i) => i.feature.id)).toEqual(['today']);
    expect(sections.week.map((i) => i.feature.id)).toEqual(['week']);
    expect(sections.later.map((i) => i.feature.id)).toEqual(['later']);
    expect(sections.nodate.map((i) => i.feature.id)).toEqual(['nodate']);
    const all = Object.values(sections).flat();
    expect(new Set(all.map((i) => i.feature.id)).size).toBe(all.length);
    expect(focusSectionFor(items[7].feature, today)).toBe('today');
  });

  it("counts the day's work and what was completed today", () => {
    const items = [
      make('a', { status: 'in_progress' }),
      make('b', { due_date: today }),
      make('c', { status: 'done', updated_at: `${today}T09:00:00` }),
      make('d', { status: 'done', updated_at: '2026-11-20T09:00:00' }),
    ];
    expect(dailyProgress(items, focusSections(items, today), today)).toEqual({ done: 1, total: 3 });
  });
});
