import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOrganizationController } from './useOrganizationController';

export function useOrganizationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  // The sidebar's "+" next to Projects arrives here with ?new=project and opens the same dialog.
  const newProjectRequested = searchParams.get('new') === 'project';
  const [projectDialogOpen, setProjectDialogOpen] = useState(newProjectRequested);
  // Adjust during render (not in an effect) so a request on the same route opens the dialog.
  if (newProjectRequested && !projectDialogOpen) setProjectDialogOpen(true);
  const controller = useOrganizationController();
  const { createProject, dashboardSummaries, visibleProjects, workspaceId } = controller;
  useEffect(() => {
    if (newProjectRequested) setSearchParams({}, { replace: true });
  }, [newProjectRequested, setSearchParams]);
  const summaries = new Map(
    dashboardSummaries
      .filter(
        ({ project }) =>
          project.workspace_id === workspaceId &&
          visibleProjects.some(({ id }) => id === project.id),
      )
      .map((summary) => [summary.project.id, summary]),
  );
  const recentItems = [...summaries.values()]
    .flatMap(({ project, recent, epics }) => [
      ...recent.map((item) => ({
        ...item,
        project,
        href: `/planning/${workspaceId}/${project.id}/features/${item.id}`,
      })),
      ...epics
        .filter(({ status, updated_at }) => status !== 'done' && updated_at)
        .map((epic) => ({
          ...epic,
          project,
          href: `/planning/${workspaceId}/${project.id}/epics/${epic.id}`,
        })),
    ])
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 2);

  async function submitProject(event: FormEvent) {
    if (await createProject(event)) setProjectDialogOpen(false);
  }
  return {
    ...controller,
    projectDialogOpen,
    setProjectDialogOpen,
    recentItems,
    summaries,
    submitProject,
  };
}
