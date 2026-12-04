/**
 * Primary destinations of the application shell. Pure data and rules: no React, no API.
 *
 * Forge 0.2.0 ships navigation entries before every destination has its own page. Each
 * entry therefore says honestly what it opens today:
 *
 * - Today      `/`                       the Today page.
 * - Inbox      `/inbox`                  its own page: Inbox items without an Epic (`/inbox/new` is New task).
 * - Upcoming   `/upcoming`              its own page: a month calendar and the days ahead.
 * - Projects   `/overview`               the existing organization and planning entry point.
 * - Review     `/review`                 its own page: work in Verify (`/?view=verify` redirects here).
 * - Insights   `/insights`               its own page: workflow state of the active workspace.
 * - Settings   `/settings`               preferences, data and the application.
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
    path: '/inbox',
    note: 'Inbox items that have no Epic yet.',
  },
  upcoming: {
    id: 'upcoming',
    label: 'Upcoming',
    path: '/upcoming',
    note: 'Your month and the days ahead.',
  },
  projects: { id: 'projects', label: 'Projects', path: '/overview' },
  review: {
    id: 'review',
    label: 'Review',
    path: '/review',
    note: 'Work waiting for verification.',
  },
  insights: {
    id: 'insights',
    label: 'Insights',
    path: '/insights',
    note: 'Activity and bottlenecks of this workspace.',
  },
  more: { id: 'more', label: 'More', path: '/more' },
  settings: { id: 'settings', label: 'Settings', path: '/settings' },
};

/** Sidebar order. */
export const SIDEBAR_DESTINATIONS: DestinationId[] = [
  'today',
  'inbox',
  'upcoming',
  'projects',
  'review',
  'insights',
];

/**
 * Bottom navigation levels. Five labels when they fit their cells, four when five would be
 * cramped, three when even four would break a word (320 px with 200 % text). What a level leaves
 * out is listed in More, so nothing becomes unreachable and no text scaling is limited.
 */
export const BOTTOM_DESTINATIONS: DestinationId[] = [
  'today',
  'inbox',
  'upcoming',
  'projects',
  'more',
];
export const BOTTOM_DESTINATIONS_COMPACT: DestinationId[] = ['today', 'inbox', 'projects', 'more'];
export const BOTTOM_DESTINATIONS_MINIMAL: DestinationId[] = ['today', 'projects', 'more'];
export const BOTTOM_LEVELS: DestinationId[][] = [
  BOTTOM_DESTINATIONS,
  BOTTOM_DESTINATIONS_COMPACT,
  BOTTOM_DESTINATIONS_MINIMAL,
];

/** Destinations that live in More: every secondary destination the bar does not show. */
export function moreDestinations(visible: DestinationId[]): DestinationId[] {
  return (['inbox', 'upcoming', 'review', 'insights'] as DestinationId[]).filter(
    (id) => !visible.includes(id),
  );
}

/** Earlier links to views that are pages of their own now keep working: they redirect. */
const LEGACY_VIEW_ROUTES: Record<string, string> = {
  unorganized: '/inbox',
  upcoming: '/upcoming',
  verify: '/review',
};

export function legacyViewRoute(view: string | null): string | null {
  return (view && LEGACY_VIEW_ROUTES[view]) || null;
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
  if (pathname === '/inbox' || pathname.startsWith('/inbox/')) return 'inbox';
  if (pathname === '/upcoming') return 'upcoming';
  if (pathname === '/review') return 'review';
  if (pathname === '/insights') return 'insights';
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
