import { entriesForView, formatLocalDate, dueLabel, type TodayItem } from '../today/index';

/**
 * Inbox membership (the rules, as the current model defines them):
 *
 * - A task is in the Inbox while it is open, lives in the workspace's Inbox project and has no
 *   Epic. That is the existing "unorganized" rule; there is no second Inbox entity and no copy.
 * - Capturing without a project puts it there (Today, Inbox and New task share one path).
 * - It leaves the Inbox when it is moved to another project, gets an Epic, or is completed.
 *   Completing again as "not done" (Undo) brings it back, because nothing else changed.
 * - Setting or clearing a date or a priority does not move it: dates are not organization.
 */
export function inboxItems(items: TodayItem[], inboxProjectId: string | null): TodayItem[] {
  return entriesForView('unorganized', items, {
    todayIso: formatLocalDate(new Date()),
    dependencies: [],
    inboxProjectId,
  }).map(({ item }) => item);
}

export function itemKey(item: TodayItem): string {
  return `${item.projectId}:${item.feature.id}`;
}

function localIso(timestamp: string): string | null {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : formatLocalDate(date);
}

function daysBetween(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

/** "Captured today", "Captured yesterday", "Captured Dec 1": by the local date of creation. */
export function capturedLabel(createdAt: string, todayIso: string): string {
  const iso = localIso(createdAt);
  if (!iso) return 'Captured';
  const ago = daysBetween(iso, todayIso);
  if (ago <= 0) return 'Captured today';
  if (ago === 1) return 'Captured yesterday';
  const [year, month, day] = iso.split('-').map(Number);
  const label = new Date(year, month - 1, day).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
  });
  return `Captured ${label}`;
}

/** The line under an Inbox title: where it is (nowhere yet), when it was captured, its date. */
export function inboxSecondary(item: TodayItem, todayIso: string): string {
  return [
    'No project',
    capturedLabel(item.feature.created_at, todayIso),
    item.feature.due_date ? dueLabel(item.feature.due_date, todayIso) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
