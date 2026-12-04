import { describe, expect, it } from 'vitest';
import {
  destinationText,
  nextMonday,
  resolveDate,
  titleProblem,
  valuesFromDraft,
  EMPTY_TASK,
} from './newTaskModel';

describe('dates of the form', () => {
  it.each([
    ['2026-12-03', '2026-12-07'], // Thursday
    ['2026-12-06', '2026-12-07'], // Sunday
    ['2026-12-07', '2026-12-14'], // Monday goes to the next one
    ['2026-12-28', '2027-01-04'], // across the year
  ])('next week after %s starts on %s', (from, expected) => {
    expect(nextMonday(from)).toBe(expected);
  });

  it('resolves each choice against the local day without UTC conversion', () => {
    expect(resolveDate('none', '', '2026-12-03')).toBeNull();
    expect(resolveDate('today', '', '2026-12-03')).toBe('2026-12-03');
    expect(resolveDate('tomorrow', '', '2026-12-31')).toBe('2027-01-01');
    expect(resolveDate('next-week', '', '2026-12-03')).toBe('2026-12-07');
    expect(resolveDate('custom', '2026-02-28', '2026-12-03')).toBe('2026-02-28');
    expect(resolveDate('custom', '', '2026-12-03')).toBeNull();
    expect(resolveDate('custom', '2026-2-3', '2026-12-03')).toBeNull();
  });
});

describe('destination and validation', () => {
  it('says where the task will be saved', () => {
    expect(destinationText(null)).toBe('Will be saved in Inbox');
    expect(destinationText('Forge')).toBe('Will be saved in Forge');
  });

  it('requires a title that is not blank', () => {
    expect(titleProblem('')).toBe('required');
    expect(titleProblem('   ')).toBe('required');
    expect(titleProblem('Pay hosting')).toBeNull();
  });
});

describe('draft from quick capture', () => {
  const now = new Date(2026, 11, 3);
  it('starts empty without a draft', () => {
    expect(valuesFromDraft(undefined, now)).toEqual(EMPTY_TASK);
    expect(valuesFromDraft('  ', now)).toEqual(EMPTY_TASK);
  });

  it('keeps the title and the date the line already carried', () => {
    expect(valuesFromDraft('Pagar hosting mañana', now)).toMatchObject({
      title: 'Pagar hosting',
      dateChoice: 'custom',
      customDate: '2026-12-04',
    });
    expect(valuesFromDraft('Pay hosting', now)).toMatchObject({
      title: 'Pay hosting',
      dateChoice: 'none',
    });
  });
});
