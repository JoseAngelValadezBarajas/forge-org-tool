import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  organizationApi,
  type PlanningOverview,
  type Project,
  type Workspace,
} from '@forge-org/api-client';

type Overview = { project: Project; workspace: Workspace; planning: PlanningOverview };

type Mutation = 'save' | 'archive' | 'restore';

type MutationError = { message: string; action: Mutation };

function assertProjectScope(project: Project, workspaceId: string, projectId: string) {
  if (!project || project.id !== projectId || project.workspace_id !== workspaceId) {
    throw new Error('Project not found in this workspace.');
  }
}

async function loadOverview(workspaceId: string, projectId: string): Promise<Overview> {
  const [project, workspaces] = await Promise.all([
    organizationApi.getProject(workspaceId, projectId),
    organizationApi.listWorkspaces(),
  ]);
  assertProjectScope(project, workspaceId, projectId);
  const workspace = workspaces.find((item) => item.id === workspaceId);
  if (!workspace) throw new Error('Owning Workspace not found.');
  const planning = await organizationApi.planningOverview(workspaceId, projectId);
  return { project, workspace, planning };
}

export function useProjectOverviewController({
  workspaceId,
  projectId,
}: {
  workspaceId: string;
  projectId: string;
}) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [epicOpen, setEpicOpen] = useState(false);
  const [epicError, setEpicError] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [mutationError, setMutationError] = useState<MutationError | null>(null);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let current = true;
    void loadOverview(workspaceId, projectId)
      .then((data) => {
        if (current) setOverview(data);
      })
      .catch((cause: unknown) => {
        if (current)
          setLoadError(cause instanceof Error ? cause.message : 'Unable to load project overview.');
      });
    return () => {
      current = false;
    };
  }, [workspaceId, projectId, attempt]);

  function retryLoad() {
    setLoadError('');
    setOverview(null);
    setAttempt((value) => value + 1);
  }

  function clearFeedback() {
    setMutationError(null);
    setSuccess('');
  }

  async function mutate(action: Mutation) {
    if (!overview || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    clearFeedback();
    setConfirmArchive(false);
    try {
      const project =
        action === 'save'
          ? await organizationApi.updateProject(workspaceId, projectId, { name, description })
          : await organizationApi.setProjectStatus(
              workspaceId,
              projectId,
              action === 'archive' ? 'archived' : 'active',
            );
      assertProjectScope(project, workspaceId, projectId);
      setOverview((data) => data && { ...data, project });
      window.dispatchEvent(new Event('forge:projects-changed'));
      if (action === 'save') setEditing(false);
      setSuccess(
        action === 'save'
          ? 'Project saved'
          : action === 'archive'
            ? 'Project archived'
            : 'Project restored',
      );
    } catch (cause) {
      setMutationError({
        message: cause instanceof Error ? cause.message : 'Unable to update project.',
        action,
      });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    void mutate('save');
  }

  function openEpic(open: boolean) {
    setEpicError('');
    setEpicOpen(open);
  }

  async function createEpic(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (overview?.project.status !== 'active' || overview.workspace.archived_at || inFlight.current)
      return;
    const data = new FormData(event.currentTarget);
    const title = String(data.get('title') ?? '').trim();
    if (!title) return;
    inFlight.current = true;
    setBusy(true);
    setEpicError('');
    try {
      const epic = await organizationApi.createEpic(
        workspaceId,
        projectId,
        title,
        String(data.get('description') ?? '').trim(),
      );
      setOverview(
        (current) =>
          current && {
            ...current,
            planning: {
              ...current.planning,
              epics: [...current.planning.epics, { ...epic, features: [] }],
            },
          },
      );
      setEpicOpen(false);
    } catch (cause) {
      setEpicError(cause instanceof Error ? cause.message : 'Unable to create Epic.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const activeEpics = overview?.planning.epics.filter((epic) => !epic.archived_at) ?? [];
  const featureCount = activeEpics.reduce(
    (sum, epic) => sum + epic.features.length,
    overview?.planning.unassigned_features.length ?? 0,
  );
  const progress = activeEpics
    .flatMap((epic) => epic.features)
    .concat(overview?.planning.unassigned_features ?? [])
    .filter(({ status }) => status === 'done').length;
  return {
    overview,
    loadError,
    editing,
    setEditing,
    name,
    setName,
    description,
    setDescription,
    confirmArchive,
    setConfirmArchive,
    busy,
    mutationError,
    success,
    retryLoad,
    clearFeedback,
    mutate,
    save,
    project: overview?.project,
    activeEpics,
    featureCount,
    progress: featureCount ? Math.round((progress / featureCount) * 100) : 0,
    epicOpen,
    epicError,
    openEpic,
    createEpic,
  };
}
