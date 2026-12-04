import { describe, expect, it } from 'vitest';
import {
  BOTTOM_DESTINATIONS,
  BOTTOM_DESTINATIONS_COMPACT,
  BOTTOM_DESTINATIONS_MINIMAL,
  DESTINATIONS,
  activeBottomDestination,
  activeDestination,
  fitsFiveDestinations,
  legacyViewRoute,
  moreDestinations,
} from './destinations';

describe('activeDestination', () => {
  it.each([
    ['/', '', 'today'],
    ['/', '?view=due', 'today'],
    ['/', '?view=unorganized', 'inbox'],
    ['/inbox', '', 'inbox'],
    ['/inbox/new', '', 'inbox'],
    ['/', '?view=upcoming', 'upcoming'],
    ['/', '?view=verify', 'review'],
    ['/review', '', 'review'],
    ['/insights', '', 'insights'],
    ['/settings', '', 'settings'],
    ['/overview', '', 'projects'],
    ['/projects/w/p', '', 'projects'],
    ['/planning/w/p/epics/e', '', 'projects'],
    ['/transfer/w/p', '', 'projects'],
    ['/more', '', 'more'],
    ['/settings/storage', '', 'settings'],
    ['/workspaces/w/settings', '', 'settings'],
  ])('%s%s is %s', (pathname, search, expected) => {
    expect(activeDestination(pathname, search)).toBe(expected);
  });
});

describe('destinations', () => {
  it('opens only paths that exist', () => {
    expect(DESTINATIONS.review.path).toBe('/review');
    expect(DESTINATIONS.insights.path).toBe('/insights');
    expect(legacyViewRoute('verify')).toBe('/review');
    for (const id of [...BOTTOM_DESTINATIONS, 'review', 'insights'] as const) {
      expect(DESTINATIONS[id].path).toMatch(/^\//);
    }
  });

  it('moves Upcoming into More when the bar shows four destinations', () => {
    expect(BOTTOM_DESTINATIONS_COMPACT).not.toContain('upcoming');
    expect(moreDestinations(BOTTOM_DESTINATIONS_COMPACT)).toContain('upcoming');
    expect(moreDestinations(BOTTOM_DESTINATIONS)).not.toContain('upcoming');
  });

  it('moves Inbox and Upcoming into More at the smallest level, so nothing is unreachable', () => {
    expect(moreDestinations(BOTTOM_DESTINATIONS_MINIMAL)).toEqual([
      'inbox',
      'upcoming',
      'review',
      'insights',
    ]);
    expect(activeBottomDestination('inbox', BOTTOM_DESTINATIONS_MINIMAL)).toBe('more');
  });

  it('keeps More current for destinations the bar does not show', () => {
    expect(activeBottomDestination('review', BOTTOM_DESTINATIONS)).toBe('more');
    expect(activeBottomDestination('settings', BOTTOM_DESTINATIONS)).toBe('more');
    expect(activeBottomDestination('upcoming', BOTTOM_DESTINATIONS_COMPACT)).toBe('more');
    expect(activeBottomDestination('upcoming', BOTTOM_DESTINATIONS)).toBe('upcoming');
  });
});

describe('fitsFiveDestinations', () => {
  it('fits when the longest word is narrower than its cell', () => {
    expect(fitsFiveDestinations(360, [48, 40, 62], 8)).toBe(true); // cell 64
  });
  it('does not fit when scaled text makes a word wider than its cell', () => {
    expect(fitsFiveDestinations(360, [48, 40, 93], 8)).toBe(false);
  });
  it('assumes a fit when nothing is measurable', () => {
    expect(fitsFiveDestinations(0, [100], 8)).toBe(true);
    expect(fitsFiveDestinations(360, [], 8)).toBe(true);
  });
});
