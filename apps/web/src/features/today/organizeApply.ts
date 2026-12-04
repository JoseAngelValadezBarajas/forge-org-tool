import { organizationApi, type Feature, type Project } from '@forge-org/api-client';
import type { OrganizePlan } from './organize';
import type { TodayItem } from './todayModel';

/** A plan that moved the task but then failed to apply its other changes. */
export class PartialOrganizeError extends Error {
  readonly current: TodayItem;
  constructor(reason: string, current: TodayItem) {
    super(`Moved, but the other changes failed: ${reason}`);
    this.name = 'PartialOrganizeError';
    this.current = current;
  }
}

export function updateTaskFeature(
  item: TodayItem,
  values: Parameters<typeof organizationApi.updateFeature>[3],
): Promise<Feature> {
  return organizationApi.updateFeature(item.workspaceId, item.projectId, item.feature.id, values);
}

/**
 * Runs the API calls of one organize plan: an optional move first, then the remaining field
 * changes in the final project. `onStep` receives each intermediate state so the lists can show
 * a move that already happened even when the next call fails (then a `PartialOrganizeError`).
 */
export async function applyOrganizePlan(
  item: TodayItem,
  plan: OrganizePlan,
  projects: Project[],
  onStep: (previous: TodayItem, next: TodayItem) => void,
): Promise<TodayItem> {
  let current = item;
  try {
    if (plan.move) {
      const moved = await organizationApi.moveFeature(
        item.workspaceId,
        item.projectId,
        item.feature.id,
        plan.move.projectId,
        plan.move.epicId,
      );
      const destination = projects.find((project) => project.id === plan.move?.projectId);
      const next: TodayItem = {
        ...item,
        feature: moved,
        projectId: plan.move.projectId,
        projectName: destination?.name ?? item.projectName,
      };
      onStep(item, next);
      current = next;
    }
    if (plan.update) {
      const updated = await updateTaskFeature(current, plan.update);
      const next: TodayItem = { ...current, feature: updated };
      onStep(current, next);
      current = next;
    }
    return current;
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : 'Unable to organize the task.';
    if (current === item) throw cause instanceof Error ? cause : new Error(reason);
    throw new PartialOrganizeError(reason, current);
  }
}
