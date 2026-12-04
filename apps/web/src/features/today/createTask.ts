import { organizationApi, type Feature, type Project } from '@forge-org/api-client';
import type { TodayItem } from './todayModel';

export type NewTask = {
  title: string;
  notes?: string;
  dueDate?: string | null;
  /** The project that receives the task; the Inbox when absent. */
  project?: Project;
};

/**
 * The single persistence path for every new task: quick capture on Today and Inbox and the New
 * task form. A task without a project is created in the workspace's Inbox project.
 */
export async function createTask(
  target: { workspaceId: string; project: Project },
  task: NewTask,
): Promise<TodayItem> {
  const project = task.project ?? target.project;
  const notes = task.notes?.trim();
  const extra: Partial<Pick<Feature, 'notes' | 'due_date'>> = {};
  if (task.dueDate) extra.due_date = task.dueDate;
  if (notes) extra.notes = notes;
  const feature = await organizationApi.createFeature(
    target.workspaceId,
    project.id,
    task.title.trim(),
    undefined,
    Object.keys(extra).length > 0 ? extra : undefined,
  );
  return {
    feature,
    workspaceId: target.workspaceId,
    projectId: project.id,
    projectName: project.name,
  };
}
