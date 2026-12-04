import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Project } from '@forge-org/api-client';
import { createTask, useTodayData } from '../today/index';
import {
  destinationText,
  localToday,
  resolveDate,
  titleProblem,
  valuesFromDraft,
  type NewTaskValues,
} from './newTaskModel';

/**
 * New task: the full form behind quick capture. It saves through the same `createTask` as the
 * capture line, so a task takes one path to storage whichever way it is written. Without a
 * project it goes to the Inbox of the active workspace; with one it is created there directly.
 */
export function useNewTaskController() {
  const today = useTodayData();
  const { requestBootstrap, setItems } = today;
  const target = today.data?.target ?? null;
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState<NewTaskValues>(() =>
    valuesFromDraft((location.state as { draft?: unknown } | null)?.draft, new Date()),
  );
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    requestBootstrap();
  }, [requestBootstrap]);

  // The title is where writing starts, as soon as the form is on screen.
  const loadingForm = today.status === 'loading' || (today.status === 'ready' && !today.data);
  useEffect(() => {
    if (!loadingForm) titleRef.current?.focus();
  }, [loadingForm]);

  const projects = useMemo<Project[]>(
    () => (today.data?.projects ?? []).filter((project) => project.id !== target?.project.id),
    [today.data, target],
  );
  const chosen = projects.find((project) => project.id === values.projectId) ?? null;
  const todayIso = localToday();
  const dueDate = resolveDate(values.dateChoice, values.customDate, todayIso);
  const loading = today.status === 'loading' || (today.status === 'ready' && !today.data);
  const problem = submitted ? titleProblem(values.title) : null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    setSubmitted(true);
    if (titleProblem(values.title) || !target) {
      titleRef.current?.focus();
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      const created = await createTask(target, {
        title: values.title,
        notes: values.notes,
        dueDate,
        project: chosen ?? undefined,
      });
      setItems((existing) => [...existing, created]);
      const where = chosen ? chosen.name : 'Inbox';
      navigate('/inbox', {
        state: { notice: `Added “${created.feature.title}” to ${where}` },
      });
    } catch (cause) {
      // The form keeps everything that was typed, so a retry costs nothing.
      setError(cause instanceof Error ? cause.message : 'Unable to add the task.');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return {
    loading,
    values,
    setValue: <K extends keyof NewTaskValues>(key: K, value: NewTaskValues[K]) =>
      setValues((current) => ({ ...current, [key]: value })),
    projects,
    destination: destinationText(chosen?.name ?? null),
    titleProblem: problem,
    titleRef,
    saving,
    error,
    todayIso,
    loadError: today.status === 'error' ? today.error : '',
    submit,
    cancel: () => navigate('/inbox'),
  };
}
