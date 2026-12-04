import type { Feature } from '@forge-org/api-client';
import type { useFeatureDetailPage } from '../useFeatureDetailPage';

export type FeatureDetailModel = ReturnType<typeof useFeatureDetailPage>;

export const titleCase = (value?: string | null) =>
  value ? value.replaceAll('_', ' ') : 'Unknown';

/** `US-1A2B3C4D` / `BUG-1A2B3C4D`: the stored id prefix with the kind (the model has no sequential key). */
export const workItemIdentifier = (feature: Pick<Feature, 'id' | 'kind'>) =>
  `${feature.kind === 'bug' ? 'BUG' : 'US'}-${feature.id.slice(0, 8).toUpperCase()}`;

export type WorkItemAction = { label: string; status: Feature['status']; primary: boolean };

/**
 * What a work item can do next, from its stored status. Every status may move to any other (the
 * Board allows it too), so these are the natural next steps, not new rules: nothing is blocked
 * and nothing is claimed as verified. A finished item offers no action.
 */
export function workItemActions(status: string): WorkItemAction[] {
  if (status === 'in_progress')
    return [{ label: 'Enviar a Verify', status: 'verify', primary: true }];
  if (status === 'verify') {
    return [
      { label: 'Marcar como Done', status: 'done', primary: true },
      { label: 'Devolver a In Progress', status: 'in_progress', primary: false },
    ];
  }
  if (status === 'done') return [];
  return [{ label: 'Iniciar trabajo', status: 'in_progress', primary: true }];
}
