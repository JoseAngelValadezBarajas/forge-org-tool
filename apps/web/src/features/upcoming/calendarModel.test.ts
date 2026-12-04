import { describe, expect, it } from 'vitest';
import type { Feature } from '@forge-org/api-client';
import type { TodayItem } from '../today/index';
import {
  addMonths,
  cellSummary,
  daysInMonth,
  monthGrid,
  monthTitle,
  moveFocus,
  tasksByDate,
  upcomingAgenda,
  weekdayIndex,
  weekdayInitials,
} from './calendarModel';

function task(id: string, due: string | null, status = 'backlog'): TodayItem {
  return {
    workspaceId: 'w1',
    projectId: 'p1',
    projectName: 'Forge',
    feature: { id, title: id, due_date: due, status } as Feature,
  };
}

describe('month grid', () => {
  it('lays December 2026 out Monday to Sunday in five weeks, with its neighbours', () => {
    const weeks = monthGrid({ year: 2026, month: 11 });
    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0][0]).toEqual({ iso: '2026-11-30', day: 30, inMonth: false });
    expect(weeks[0][1]).toEqual({ iso: '2026-12-01', day: 1, inMonth: true });
    expect(weeks[4][6]).toEqual({ iso: '2027-01-03', day: 3, inMonth: false });
  });

  it.each([
    [{ year: 2026, month: 1 }, 28, 5], // February 2026 starts on a Sunday
    [{ year: 2024, month: 1 }, 29, 5], // a leap year
    [{ year: 2026, month: 3 }, 30, 5],
    [{ year: 2026, month: 7 }, 31, 6], // August 2026 starts on a Saturday and needs six weeks
    [{ year: 2027, month: 1 }, 28, 4], // February 2027 starts on a Monday and fits four
  ])('handles %o: %i days over %i weeks', (ref, days, weeks) => {
    expect(daysInMonth(ref)).toBe(days);
    const grid = monthGrid(ref);
    expect(grid).toHaveLength(weeks);
    expect(grid.flat().filter((cell) => cell.inMonth)).toHaveLength(days);
  });

  it('starts every grid on a Monday', () => {
    for (let month = 0; month < 24; month += 1) {
      const ref = addMonths({ year: 2025, month: 0 }, month);
      expect(weekdayIndex(monthGrid(ref)[0][0].iso)).toBe(0);
    }
  });

  it('steps across years in both directions', () => {
    expect(addMonths({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(addMonths({ year: 2026, month: 5 }, 25)).toEqual({ year: 2028, month: 6 });
  });
});

describe('tasks on the calendar', () => {
  const items = [
    task('b', '2026-12-04'),
    task('a', '2026-12-04'),
    task('done', '2026-12-04', 'done'),
    task('undated', null),
    task('later', '2027-03-01'),
  ];

  it('groups open dated work by its stored date, sorted by title, without UTC shifts', () => {
    const byDate = tasksByDate(items);
    expect(byDate.get('2026-12-04')?.map((entry) => entry.feature.id)).toEqual(['a', 'b']);
    expect(byDate.has('2026-12-05')).toBe(false);
    expect(byDate.get('2027-03-01')).toHaveLength(1);
  });

  it('summarises a cell by its only task or its count', () => {
    expect(cellSummary([])).toBe('');
    expect(cellSummary([task('Release', '2026-12-04')])).toBe('Release');
    expect(cellSummary([task('a', '2026-12-04'), task('b', '2026-12-04')])).toBe('2 tasks');
  });

  it('builds the agenda from dates after today inside the horizon, soonest first', () => {
    const byDate = tasksByDate([
      task('today', '2026-12-03'),
      task('soon', '2026-12-04'),
      task('edge', '2026-12-17'),
      task('beyond', '2026-12-18'),
      task('past', '2026-12-01'),
    ]);
    expect(upcomingAgenda(byDate, '2026-12-03', 14).map((entry) => entry.feature.id)).toEqual([
      'soon',
      'edge',
    ]);
  });
});

describe('keyboard movement', () => {
  it.each([
    ['2026-12-03', 'ArrowLeft', '2026-12-02'],
    ['2026-12-31', 'ArrowRight', '2027-01-01'],
    ['2026-12-03', 'ArrowUp', '2026-11-26'],
    ['2026-12-03', 'ArrowDown', '2026-12-10'],
    ['2026-12-03', 'Home', '2026-11-30'],
    ['2026-12-03', 'End', '2026-12-06'],
    ['2026-01-31', 'PageDown', '2026-02-28'],
    ['2024-01-31', 'PageDown', '2024-02-29'],
    ['2026-03-31', 'PageUp', '2026-02-28'],
    ['2026-12-03', 'PageDown', '2027-01-03'],
  ] as const)('%s + %s -> %s', (from, key, expected) => {
    expect(moveFocus(from, key)).toBe(expected);
  });

  it('moves by a year with Shift+PageUp / PageDown, clamping 29 February', () => {
    expect(moveFocus('2024-02-29', 'PageDown', true)).toBe('2025-02-28');
    expect(moveFocus('2026-12-03', 'PageUp', true)).toBe('2025-12-03');
  });
});

describe('labels', () => {
  it('names the month and the weekdays in the language of the user', () => {
    expect(monthTitle({ year: 2026, month: 11 }, 'es-MX')).toBe('Diciembre 2026');
    expect(monthTitle({ year: 2026, month: 11 }, 'en-US')).toBe('December 2026');
    expect(weekdayInitials('es-MX')).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D']);
    expect(weekdayInitials('en-US')).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
  });
});
