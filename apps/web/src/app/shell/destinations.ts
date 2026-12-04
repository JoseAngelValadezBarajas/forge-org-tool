/**
 * Primary destinations of the application shell. Pure data and rules: no React, no API.
 *
 * Forge 0.2.0 ships navigation entries before every destination has its own page. Each
 * entry therefore says honestly what it opens today:
 *
 * - Today      `/`                       the Today page.
 * - Inbox      `/?view=unorganized`      Today's Unorganized decision view: Inbox items without an Epic.
 * - Upcoming   `/?view=upcoming`         Today's Upcoming decision view: due in the next two weeks.
 * - Projects   `/overview`               the existing organization and planning entry point.
 * - Review     `/?view=verify`           Today's Verify decision view: work waiting for verification.
 * - Insights   pending                   no page, no metrics: the entry is disabled.
 * - More       `/more`                   secondary navigation (compact layouts).
 */
export type DestinationId =
  'today' | 'inbox' | 'upcoming' | 'projects' | 'review' | 'insights' | 'more' | 'settings';

export interface Destination {
  id: DestinationId;
  label: string;
  /** Absent while the destination does not exist yet. */
  path?: string;
  /** What the destination opens today, when it is an existing view that only approximates it. */
  note?: string;
}

export const DESTINATIONS: Record<DestinationId, Destination> = {
  today: { id: 'today', label: 'Today', path: '/' },
  inbox: {
    id: 'inbox',
    label: 'Inbox',
    path: '/?view=unorganized',
    note: 'Inbox items that have no Epic yet.',
  },
  upcoming: {
    id: 'upcoming',
    label: 'Upcoming',
    path: '/?view=upcoming',
    note: 'Work due in the next two weeks.',
  },
  projects: { id: 'projects', label: 'Projects', path: '/overview' },
  review: {
    id: 'review',
    label: 'Review',
    path: '/?view=verify',
    note: 'Work waiting for verification.',
  },
  insights: { id: 'insights', label: 'Insights', note: 'Not available yet.' },
  more: { id: 'more', label: 'More', path: '/more' },
  settings: { id: 'settings', label: 'Settings' },
};

/** Sidebar order. Insights stays visible but disabled until it exists. */
export const SIDEBAR_DESTINATIONS: DestinationId[] = [
  'today',
  'inbox',
  'upcoming',
  'projects',
  'review',
  'insights',
];

/** Bottom navigation with room for five labels, and with four when it is cramped. */
export const BOTTOM_DESTINATIONS: DestinationId[] = [
  'today',
  'inbox',
  'upcoming',
  'projects',
  'more',
];
export const BOTTOM_DESTINATIONS_COMPACT: DestinationId[] = ['today', 'inbox', 'projects', 'more'];

/** Destinations that live in More, in the order More lists them. */
export function moreDestinations(compact: boolean): DestinationId[] {
  return compact ? ['upcoming', 'review', 'insights'] : ['review', 'insights'];
}

const DECISION_VIEW_DESTINATION: Record<string, DestinationId> = {
  unorganized: 'inbox',
  upcoming: 'upcoming',
  verify: 'review',
};

/** Which destination a location belongs to. Deep routes belong to their parent destination. */
export function activeDestination(pathname: string, search = ''): DestinationId {
  if (pathname === '/') {
    const view = new URLSearchParams(search).get('view') ?? '';
    return DECISION_VIEW_DESTINATION[view] ?? 'today';
  }
  if (pathname === '/more') return 'more';
  if (pathname === '/overview') return 'projects';
  if (/^\/(projects|planning|transfer)(\/|$)/.test(pathname)) return 'projects';
  if (/^\/(settings|workspaces)(\/|$)/.test(pathname)) return 'settings';
  return 'today';
}

/** The bottom bar item that is current: everything it does not show belongs to More. */
export function activeBottomDestination(
  active: DestinationId,
  visible: DestinationId[],
): DestinationId {
  return visible.includes(active) ? active : 'more';
}

/**
 * Whether five labels fit their cells. Widths are measured text widths of the longest word
 * of each label, so system text scaling and long translations are part of the decision.
 * An unmeasurable layout (width 0, as in jsdom) is assumed to fit.
 */
export function fitsFiveDestinations(
  containerWidth: number,
  longestWordWidths: number[],
  itemPaddingInline: number,
  cells = 5,
): boolean {
  if (containerWidth <= 0 || longestWordWidths.length === 0) return true;
  const cell = containerWidth / cells - itemPaddingInline;
  return Math.max(...longestWordWidths) <= cell;
}
