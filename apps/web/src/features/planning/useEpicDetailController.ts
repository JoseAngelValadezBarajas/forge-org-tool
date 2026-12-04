import { useCallback, useEffect, useRef, useState, type FormEvent, type TouchEvent } from 'react';
import { useIsMobile } from '../../platform/useIsMobile';
import { useParams } from 'react-router-dom';
import {
  organizationApi,
  type Epic,
  type EpicStatus,
  type Feature,
  type PlanningOverview,
  type Project,
  type WorkspaceTag,
} from '@forge-org/api-client';
import {
  PLANNING_COLUMN_STATUSES,
  type PlanningColumnStatus,
} from './components/KanbanColumn/KanbanColumn';
import { usePointerKanbanDrag } from './usePointerKanbanDrag';

export const statuses: EpicStatus[] = ['backlog', 'ready', 'in_progress', 'verify', 'done'];

export function useEpicDetailController() {
  const { workspaceId = '', projectId = '', epicId = '' } = useParams();
  const currentEpicId = useRef(epicId);
  const [project, setProject] = useState<Project | null>(null);
  const [epic, setEpic] = useState<Epic | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<string>('backlog');
  const [features, setFeatures] = useState<Feature[]>([]);
  const [featureSearch, setFeatureSearch] = useState('');
  const [featureKind, setFeatureKind] = useState('all');
  const [featurePriority, setFeaturePriority] = useState('all');
  const [featureTag, setFeatureTag] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [createItemOpen, setCreateItemOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState<PlanningColumnStatus>('backlog');
  const [createError, setCreateError] = useState('');
  const creating = useRef(false);
  const moving = useRef(new Set<string>());
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemKind, setNewItemKind] = useState<'story' | 'bug'>('story');
  const [newItemTags, setNewItemTags] = useState<string[]>([]);
  const [newBugSeverity, setNewBugSeverity] = useState('medium');
  const [newBugSteps, setNewBugSteps] = useState('');
  const [newBugExpected, setNewBugExpected] = useState('');
  const [newBugActual, setNewBugActual] = useState('');
  const [workspaceTags, setWorkspaceTags] = useState<WorkspaceTag[]>([]);
  const [mobileStatus, setMobileStatus] = useState<PlanningColumnStatus>('in_progress');
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    currentEpicId.current = epicId;
  }, [epicId]);

  const load = useCallback(
    async (isCurrent: () => boolean = () => true) => {
      setLoading(true);
      setError('');
      try {
        const [nextProject, overview]: [Project, PlanningOverview] = await Promise.all([
          organizationApi.getProject(workspaceId, projectId),
          organizationApi.planningOverview(workspaceId, projectId),
        ]);
        if (!isCurrent()) return;
        const match = overview.epics.find(
          (item) => item.id === epicId && item.project_id === projectId,
        );
        if (nextProject.id !== projectId || nextProject.workspace_id !== workspaceId) {
          throw new Error('Project not found in this workspace.');
        }
        if (epicId && !match) throw new Error('Epic not found in this project.');
        setProject(nextProject);
        setEpic(match ?? null);
        setTitle(match?.title ?? '');
        setDescription(match?.description ?? '');
        setStatus(match?.status ?? 'backlog');
        setFeatures(
          match?.features ?? [
            ...overview.epics.filter((item) => !item.archived_at).flatMap((item) => item.features),
            ...overview.unassigned_features,
          ],
        );
      } catch (cause) {
        if (isCurrent())
          setError(cause instanceof Error ? cause.message : 'Unable to load Epic detail.');
      } finally {
        if (isCurrent()) setLoading(false);
      }
    },
    [epicId, projectId, workspaceId],
  );

  useEffect(() => {
    let current = true;
    queueMicrotask(() => void load(() => current));
    return () => {
      current = false;
    };
  }, [load]);

  useEffect(() => {
    let current = true;
    void organizationApi.listWorkspaceTags(workspaceId).then(
      (tags) => current && setWorkspaceTags(tags),
      () => current && setError('Workspace tags could not be loaded.'),
    );
    return () => {
      current = false;
    };
  }, [workspaceId]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!epic || epic.id !== epicId || project?.status !== 'active' || !title.trim()) return;
    setSaved(false);
    setError('');
    try {
      const updated = await organizationApi.updateEpic(workspaceId, projectId, epic.id, {
        title: title.trim(),
        description: description.trim() || null,
        ...(statuses.includes(status as EpicStatus) ? { status: status as EpicStatus } : {}),
      });
      if (currentEpicId.current !== epic.id) return;
      setEpic(updated);
      setTitle(updated.title);
      setDescription(updated.description ?? '');
      setStatus(updated.status);
      setSaved(true);
      setEditing(false);
    } catch (cause) {
      if (currentEpicId.current !== epic.id) return;
      setError(cause instanceof Error ? cause.message : 'Unable to save Epic.');
    }
  }

  async function moveFeature(
    feature: Feature,
    values: { status?: Feature['status']; priority?: Feature['priority'] },
  ) {
    if (readOnly || moving.current.has(feature.id)) return;
    moving.current.add(feature.id);
    setError('');
    try {
      const updated = await organizationApi.updateFeature(
        workspaceId,
        projectId,
        feature.id,
        values,
      );
      setFeatures((items) => items.map((item) => (item.id === updated.id ? updated : item)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update Work Item.');
    } finally {
      moving.current.delete(feature.id);
    }
  }

  function openCreate(status: PlanningColumnStatus = 'backlog') {
    setCreateStatus(status);
    setCreateError('');
    setCreateItemOpen(true);
  }

  function changeColumn(direction: -1 | 1) {
    const index = PLANNING_COLUMN_STATUSES.findIndex(({ value }) => value === mobileStatus);
    const next = PLANNING_COLUMN_STATUSES[index + direction];
    if (next) setMobileStatus(next.value);
  }

  function startSwipe(event: TouchEvent) {
    const touch = event.touches[0];
    swipeStart.current =
      event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function finishSwipe(event: TouchEvent) {
    const start = swipeStart.current;
    swipeStart.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch || event.touches.length > 0) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.5) changeColumn(dx < 0 ? 1 : -1);
  }

  async function createWorkItem(event: FormEvent) {
    event.preventDefault();
    if (!newItemTitle.trim() || readOnly || creating.current) return;
    creating.current = true;
    setCreateError('');
    const details =
      newItemKind === 'bug'
        ? {
            kind: 'bug' as const,
            bug_severity: newBugSeverity,
            steps_to_reproduce: newBugSteps,
            expected_result: newBugExpected,
            actual_result: newBugActual,
            tags: newItemTags,
          }
        : { kind: 'story' as const, tags: newItemTags };
    try {
      const created = await organizationApi.createFeature(
        workspaceId,
        projectId,
        newItemTitle.trim(),
        epicId,
        { ...details, status: createStatus },
      );
      setFeatures((items) => [...items, created]);
      setNewItemTitle('');
      setNewItemTags([]);
      setNewBugSteps('');
      setNewBugExpected('');
      setNewBugActual('');
      setError('');
      setCreateItemOpen(false);
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create Work Item.');
    } finally {
      creating.current = false;
    }
  }

  const filteredFeatures = features.filter((feature) => {
    const query = featureSearch.trim().toLocaleLowerCase();
    const tag = featureTag.trim().toLocaleLowerCase();
    return (
      (!query || feature.title.toLocaleLowerCase().includes(query)) &&
      (featureKind === 'all' || feature.kind === featureKind) &&
      (featurePriority === 'all' || feature.priority === featurePriority) &&
      (!tag || feature.tags?.some((value: string) => value.toLocaleLowerCase().includes(tag)))
    );
  });

  const readOnly = project?.status !== 'active' || Boolean(epic?.archived_at);
  const completedCount = features.filter((feature) => feature.status === 'done').length;
  const legacyFeatures = filteredFeatures.filter(
    (feature) => !PLANNING_COLUMN_STATUSES.some((column) => column.value === feature.status),
  );
  const featurePointerDrag = usePointerKanbanDrag<Feature['status']>({
    onDrop: (id, destination) => {
      if (readOnly || !PLANNING_COLUMN_STATUSES.some((column) => column.value === destination)) {
        return;
      }
      const feature = features.find((item) => item.id === id);
      if (feature && feature.status !== destination)
        void moveFeature(feature, { status: destination });
    },
  });
  return {
    workspaceId,
    projectId,
    epicId,
    project,
    epic,
    title,
    setTitle,
    description,
    setDescription,
    status,
    setStatus,
    features,
    featureSearch,
    setFeatureSearch,
    featureKind,
    setFeatureKind,
    featurePriority,
    setFeaturePriority,
    featureTag,
    setFeatureTag,
    error,
    saved,
    loading,
    editing,
    setEditing,
    createItemOpen,
    setCreateItemOpen,
    createError,
    openCreate,
    changeColumn,
    startSwipe,
    finishSwipe,
    newItemTitle,
    setNewItemTitle,
    newItemKind,
    setNewItemKind,
    newItemTags,
    setNewItemTags,
    newBugSeverity,
    setNewBugSeverity,
    newBugSteps,
    setNewBugSteps,
    newBugExpected,
    setNewBugExpected,
    newBugActual,
    setNewBugActual,
    workspaceTags,
    mobileStatus,
    setMobileStatus,
    isMobile,
    load,
    save,
    moveFeature,
    createWorkItem,
    filteredFeatures,
    readOnly,
    completedCount,
    legacyFeatures,
    featurePointerDrag,
  };
}
