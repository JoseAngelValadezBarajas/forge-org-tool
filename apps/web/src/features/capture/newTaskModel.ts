import { addDaysIso, formatLocalDate, parseQuickCapture } from '../today/index';

/** What the Date field offers: presets resolved against the local day, or a chosen date. */
export type DateChoice = 'none' | 'today' | 'tomorrow' | 'next-week' | 'custom';

export const DATE_CHOICES: { value: DateChoice; label: string }[] = [
  { value: 'none', label: 'No date' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'next-week', label: 'Next week' },
  { value: 'custom', label: 'Choose a date…' },
];

export type NewTaskValues = {
  title: string;
  notes: string;
  /** Empty means "no project": the task is saved in the Inbox. */
  projectId: string;
  dateChoice: DateChoice;
  customDate: string;
};

export const EMPTY_TASK: NewTaskValues = {
  title: '',
  notes: '',
  projectId: '',
  dateChoice: 'none',
  customDate: '',
};

/** The Monday after `iso`, always in the future: "next week" starts there. */
export function nextMonday(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).getDay();
  return addDaysIso(iso, (8 - weekday) % 7 || 7);
}

/** The ISO date a choice stands for on `todayIso`; `null` for none or an incomplete custom date. */
export function resolveDate(
  choice: DateChoice,
  customDate: string,
  todayIso: string,
): string | null {
  switch (choice) {
    case 'today':
      return todayIso;
    case 'tomorrow':
      return addDaysIso(todayIso, 1);
    case 'next-week':
      return nextMonday(todayIso);
    case 'custom':
      return /^\d{4}-\d{2}-\d{2}$/.test(customDate) ? customDate : null;
    default:
      return null;
  }
}

/** The line that says where the task will go, for the values chosen so far. */
export function destinationText(projectName: string | null): string {
  return `Will be saved in ${projectName ?? 'Inbox'}`;
}

export type TitleProblem = 'required' | null;

export function titleProblem(title: string): TitleProblem {
  return title.trim() ? null : 'required';
}

/** A line typed in quick capture and expanded (Shift+Enter) becomes the start of the form. */
export function valuesFromDraft(draft: unknown, now: Date): NewTaskValues {
  if (typeof draft !== 'string' || !draft.trim()) return EMPTY_TASK;
  const parsed = parseQuickCapture(draft, now);
  return {
    ...EMPTY_TASK,
    title: parsed.title,
    dateChoice: parsed.dueDate ? 'custom' : 'none',
    customDate: parsed.dueDate ?? '',
  };
}

export function localToday(now = new Date()): string {
  return formatLocalDate(now);
}
