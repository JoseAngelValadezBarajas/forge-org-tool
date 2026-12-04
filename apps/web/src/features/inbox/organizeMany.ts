import type { Feature } from '@forge-org/api-client';
import {
  applyOrganizePlan,
  organizeDefaults,
  PartialOrganizeError,
  planOrganize,
  type OrganizePlan,
  type TodayItem,
} from '../today/index';
import type { Project } from '@forge-org/api-client';

/** What the user chose for the whole selection. An empty value means "leave as it is". */
export type BulkValues = {
  /** Destination project; empty keeps each task where it is. */
  projectId: string;
  /** Epic of the destination project; empty means no Epic. */
  epicId: string;
  /** Empty keeps each task's priority. */
  priority: string;
  date: { mode: 'keep' } | { mode: 'clear' } | { mode: 'set'; value: string };
};

export const KEEP_DATES: BulkValues['date'] = { mode: 'keep' };

/** The smallest API calls that give one task the shared choices. */
export function planBulk(item: TodayItem, values: BulkValues): OrganizePlan {
  const defaults = organizeDefaults(item.feature, item.projectId);
  const plan = planOrganize(item, {
    ...defaults,
    projectId: values.projectId || item.projectId,
    epicId: values.projectId || values.epicId ? values.epicId : defaults.epicId,
    priority: values.priority || defaults.priority,
  });
  const due = dueChange(item.feature, values.date);
  if (due === undefined) return plan;
  return { ...plan, update: { ...(plan.update ?? {}), due_date: due } };
}

function dueChange(feature: Feature, date: BulkValues['date']): string | null | undefined {
  if (date.mode === 'keep') return undefined;
  const next = date.mode === 'clear' ? null : date.value || null;
  return next === (feature.due_date ?? null) ? undefined : next;
}

export type BulkResult =
  | { item: TodayItem; outcome: 'organized'; next: TodayItem }
  | { item: TodayItem; outcome: 'unchanged' }
  | { item: TodayItem; outcome: 'moved-with-errors'; next: TodayItem; message: string }
  | { item: TodayItem; outcome: 'failed'; message: string };

/**
 * Applies the choices task by task. The calls are independent, not atomic: each result is reported
 * on its own and a failure never stops the rest or hides what already succeeded.
 */
export async function organizeMany(
  targets: TodayItem[],
  values: BulkValues,
  projects: Project[],
  onStep: (previous: TodayItem, next: TodayItem) => void,
): Promise<BulkResult[]> {
  const results: BulkResult[] = [];
  for (const item of targets) {
    const plan = planBulk(item, values);
    if (!plan.move && !plan.update) {
      results.push({ item, outcome: 'unchanged' });
      continue;
    }
    try {
      const next = await applyOrganizePlan(item, plan, projects, onStep);
      results.push({ item, outcome: 'organized', next });
    } catch (cause) {
      if (cause instanceof PartialOrganizeError) {
        results.push({
          item,
          outcome: 'moved-with-errors',
          next: cause.current,
          message: cause.message,
        });
      } else {
        results.push({
          item,
          outcome: 'failed',
          message: cause instanceof Error ? cause.message : 'Unable to organize the task.',
        });
      }
    }
  }
  return results;
}
