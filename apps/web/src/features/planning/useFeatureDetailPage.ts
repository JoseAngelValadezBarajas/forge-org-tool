import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { organizationApi, type Feature } from '@forge-org/api-client';
import { isNativeFilePickerAvailable, pickNativeScreenshot } from '../../platform/nativeFilePicker';
import { useFeatureDetailController } from './useFeatureDetailController';

export function useFeatureDetailPage() {
  const [editing, setEditing] = useState(false);
  const [editingCriterionId, setEditingCriterionId] = useState<string | null>(null);
  const [criterionDraft, setCriterionDraft] = useState('');
  const [screenshotPickerError, setScreenshotPickerError] = useState<string | null>(null);
  const bugScreenshotInput = useRef<HTMLInputElement>(null);
  const { workspaceId = '', projectId = '', featureId = '' } = useParams();
  const controller = useFeatureDetailController(workspaceId, projectId, featureId);
  const {
    feature,
    featureTags,
    setFeatureTags,
    workspaceTags,
    uploadAttachment,
    saveFeature,
    reload,
  } = controller;

  async function chooseBugScreenshot() {
    setScreenshotPickerError(null);
    if (!isNativeFilePickerAvailable()) {
      bugScreenshotInput.current?.click();
      return;
    }

    try {
      const picked = await pickNativeScreenshot();
      if (!picked) return;
      if ('error' in picked) {
        setScreenshotPickerError(picked.error);
        return;
      }
      await uploadAttachment(picked.file);
    } catch {
      setScreenshotPickerError('Unable to select or read screenshot.');
    }
  }

  function toggleTag(tagName: string, checked: boolean) {
    const selected = new Set(
      featureTags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    );
    if (checked) selected.add(tagName);
    else selected.delete(tagName);
    setFeatureTags([...selected].join(', '));
  }

  async function submitFeature(event: FormEvent) {
    if (await saveFeature(event)) setEditing(false);
  }

  const archived = Boolean(feature?.archived_at);
  const isBug = feature?.kind === 'bug';
  const selectedTags = featureTags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
  const knownTags = new Set(workspaceTags.map((tag) => tag.name));
  const legacyTags = selectedTags.filter((tag) => !knownTags.has(tag));
  const [parentEpic, setParentEpic] = useState<{ id: string; title: string } | null>(null);
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState('');
  const activeFeature = useRef(featureId);
  useEffect(() => {
    activeFeature.current = featureId;
  }, [featureId]);
  const parentId = feature?.epic_id;
  useEffect(() => {
    if (!parentId) return;
    let current = true;
    void organizationApi
      .planningOverview(workspaceId, projectId)
      .then((overview) => {
        const parent = overview.epics.find((item) => item.id === parentId);
        if (current && parent) setParentEpic({ id: parent.id, title: parent.title });
      })
      .catch(() => {
        /* Navigation remains available if the summary cannot load. */
      });
    return () => {
      current = false;
    };
  }, [workspaceId, projectId, parentId]);
  const epicName = parentEpic?.id === parentId ? parentEpic?.title : 'Epic board';
  const [project, setProject] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    let current = true;
    void organizationApi
      .getProject(workspaceId, projectId)
      .then((loaded) => {
        if (current) setProject({ id: projectId, name: loaded.name });
      })
      .catch(() => {
        /* The page reads without the project name when it cannot load. */
      });
    return () => {
      current = false;
    };
  }, [workspaceId, projectId]);
  const projectName = project?.id === projectId ? project.name : '';
  async function moveStatus(status: Feature['status']) {
    await updateField({ status }, status === feature?.status);
  }
  async function changePriority(priority: Feature['priority']) {
    await updateField({ priority }, priority === feature?.priority);
  }
  /** One persisted change of a work item field; the page then reads the stored state again. */
  async function updateField(values: Partial<Pick<Feature, 'status' | 'priority'>>, same: boolean) {
    if (!feature || archived || moving || editing || same) return;
    const id = feature.id;
    setMoving(true);
    setMoveError('');
    try {
      await organizationApi.updateFeature(workspaceId, projectId, id, values);
      if (activeFeature.current === id) await reload();
    } catch (cause) {
      if (activeFeature.current === id)
        setMoveError(cause instanceof Error ? cause.message : 'Unable to update work item.');
    } finally {
      if (activeFeature.current === id) setMoving(false);
    }
  }
  return {
    ...controller,
    editing,
    setEditing,
    editingCriterionId,
    setEditingCriterionId,
    criterionDraft,
    setCriterionDraft,
    screenshotPickerError,
    bugScreenshotInput,
    workspaceId,
    projectId,
    featureId,
    chooseBugScreenshot,
    toggleTag,
    submitFeature,
    archived,
    isBug,
    selectedTags,
    legacyTags,
    moving,
    moveError,
    epicName,
    projectName,
    moveStatus,
    changePriority,
  };
}
