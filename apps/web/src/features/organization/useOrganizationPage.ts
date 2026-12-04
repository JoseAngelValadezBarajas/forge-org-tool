import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { organizationApi } from '@forge-org/api-client';
import { useOrganizationController } from './useOrganizationController';

export function useOrganizationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  // The sidebar's "+" next to Projects arrives here with ?new=project and opens the same dialog.
  const newProjectRequested = searchParams.get('new') === 'project';
  const [projectDialogOpen, setProjectDialogOpen] = useState(newProjectRequested);
  // Adjust during render (not in an effect) so a request on the same route opens the dialog.
  if (newProjectRequested && !projectDialogOpen) setProjectDialogOpen(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const controller = useOrganizationController();
  const { createProject, projects, workspaceId } = controller;
  useEffect(() => {
    if (newProjectRequested) setSearchParams({}, { replace: true });
  }, [newProjectRequested, setSearchParams]);
  const [recentEpics, setRecentEpics] = useState<
    Array<{
      workspaceId: string;
      projectId: string;
      id: string;
      title: string;
      updatedAt: string;
      workItems: number;
    }>
  >([]);

  useEffect(() => {
    let current = true;
    const active = projects.filter(
      (project) => project.workspace_id === workspaceId && project.status === 'active',
    );
    void Promise.all(
      active.map(async (project) => {
        try {
          const overview = await organizationApi.planningOverview(workspaceId, project.id);
          return overview.epics
            .filter((epic) => !epic.archived_at && epic.status !== 'done')
            .map((epic) => ({
              workspaceId,
              projectId: project.id,
              id: epic.id,
              title: epic.title,
              updatedAt: epic.updated_at,
              workItems: epic.features.length,
            }));
        } catch {
          return [];
        }
      }),
    ).then((lists) => {
      if (current) {
        setRecentEpics(
          lists
            .flat()
            .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
            .slice(0, 2),
        );
      }
    });
    return () => {
      current = false;
    };
  }, [projects, workspaceId]);

  async function submitProject(event: FormEvent) {
    if (await createProject(event)) setProjectDialogOpen(false);
  }
  return {
    ...controller,
    projectDialogOpen,
    setProjectDialogOpen,
    filtersOpen,
    setFiltersOpen,
    recentEpics,
    submitProject,
  };
}
