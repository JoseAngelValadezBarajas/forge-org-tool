import { useMemo, useRef, useState, type FormEvent } from 'react';
import { createTask } from './createTask';
import { formatLocalDate, parseQuickCapture } from './quickCapture';
import { useTodayData } from './TodayDataProvider';
import { dueLabel } from './todayModel';
import type { TaskFeedback } from './useTaskActions';

/**
 * The one-line capture shared by Today and Inbox: a title and an optional natural date (Spanish
 * or English), saved to the workspace's Inbox. A second submit while one is in flight is ignored,
 * and a failed save keeps what was typed.
 */
export function useQuickCapture(feedback: TaskFeedback) {
  const { data, setItems } = useTodayData();
  const target = data?.target ?? null;
  const { setNotice, setError } = feedback;
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => parseQuickCapture(text, new Date()), [text]);
  const todayIso = formatLocalDate(new Date());

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!target || inFlight.current || !preview.title) return;
    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      const created = await createTask(target, { title: preview.title, dueDate: preview.dueDate });
      setItems((existing) => [...existing, created]);
      setText('');
      setNotice({
        message: preview.dueDate
          ? `Added “${preview.title}” · ${dueLabel(preview.dueDate, todayIso)}`
          : `Added “${preview.title}”`,
      });
      inputRef.current?.focus();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to add the task.');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return { text, setText, saving, preview, todayIso, inputRef, submit };
}
export type QuickCaptureState = ReturnType<typeof useQuickCapture>;
