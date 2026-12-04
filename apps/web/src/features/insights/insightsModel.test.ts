import { describe, expect, it } from 'vitest';
import type { Feature } from '@forge-org/api-client';
import type { TodayItem } from '../today/index';
import { barRatio, buildActivity, periodRange, snapshot, weekStart } from './insightsModel';

function item(id: string, status: string, updated: string): TodayItem {
  return {
    workspaceId: 'w',
    projectId: 'p',
    projectName: 'P',
    feature: {
      id,
      status,
      title: id,
      updated_at: updated,
      created_at: updated,
    } as unknown as Feature,
  };
}
// Local noon avoids the time zone moving the date.
const at = (iso: string) => new Date(`${iso}T12:00:00`).toISOString();

describe('insights periods', () => {
  it('uses the Monday to Sunday week that contains today', () => {
    expect(weekStart('2026-12-04')).toBe('2026-11-30'); // Friday
    expect(weekStart('2026-11-30')).toBe('2026-11-30'); // Monday
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // Sunday
    expect(periodRange('week', '2026-12-04')).toEqual({ from: '2026-11-30', to: '2026-12-06' });
  });

  it('uses today and the 29 days before it for 30 days', () => {
    expect(periodRange('30d', '2026-12-04')).toEqual({ from: '2026-11-05', to: '2026-12-04' });
  });
});

describe('insights activity', () => {
  const today = '2026-12-04';
  it('counts done work by the day of its last update and marks the current bar', () => {
    const items = [
      item('a', 'done', at('2026-11-30')),
      item('b', 'done', at('2026-12-04')),
      item('c', 'done', at('2026-12-04')),
      item('d', 'done', at('2026-11-29')), // last week: outside
      item('e', 'in_progress', at('2026-12-04')), // not done: never counted
    ];
    const activity = buildActivity(items, 'week', today);
    expect(activity.buckets.map((bucket) => bucket.value)).toEqual([1, 0, 0, 0, 2, 0, 0]);
    expect(activity.total).toBe(3);
    expect(
      activity.buckets.filter((bucket) => bucket.current).map((bucket) => bucket.label),
    ).toEqual(['V']);
  });

  it('groups 30 days in six explicit intervals whose sum is the total', () => {
    const items = [
      item('a', 'done', at('2026-11-05')),
      item('b', 'done', at('2026-12-04')),
      item('c', 'done', at('2026-11-04')),
    ];
    const activity = buildActivity(items, '30d', today);
    expect(activity.buckets).toHaveLength(6);
    expect(activity.buckets[0].value).toBe(1);
    expect(activity.buckets[5].value).toBe(1);
    expect(activity.buckets[5].current).toBe(true);
    expect(activity.total).toBe(2);
    expect(activity.total).toBe(activity.buckets.reduce((sum, bucket) => sum + bucket.value, 0));
  });

  it('leaves out and reports work whose date cannot be read', () => {
    const activity = buildActivity([item('a', 'done', 'not a date')], 'week', today);
    expect(activity.total).toBe(0);
    expect(activity.unknown).toBe(1);
  });

  it('scales bars to the largest one of the period', () => {
    expect(barRatio(7, 7)).toBe(1);
    expect(barRatio(4, 7) * 126).toBe(72);
    expect(barRatio(0, 7)).toBe(0);
    expect(barRatio(0, 0)).toBe(0);
  });
});

describe('insights snapshot', () => {
  it('counts the current state, with Blocked from open dependencies only', () => {
    const items = [
      item('a', 'in_progress', at('2026-12-01')),
      item('b', 'verify', at('2026-12-01')),
      item('c', 'ready', at('2026-12-01')),
      item('d', 'done', at('2026-12-01')),
    ];
    const result = snapshot(items, {
      todayIso: '2026-12-04',
      inboxProjectId: null,
      dependencies: [
        { blocking_feature_id: 'a', blocked_feature_id: 'c' }, // blocker open: blocked
        { blocking_feature_id: 'd', blocked_feature_id: 'b' }, // blocker done: not blocked
      ],
    });
    expect(result).toEqual({ blocked: 1, inProgress: 1, verify: 1 });
  });
});
