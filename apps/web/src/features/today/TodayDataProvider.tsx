import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { loadTodayData, type LoadedToday } from './todayData';
import { focusSections, type TodayItem } from './todayModel';
import { entriesForView, type ViewContext } from './viewsModel';
import { formatLocalDate } from './quickCapture';

type Status = 'loading' | 'ready' | 'error';

interface TodayDataValue {
  status: Status;
  error: string;
  data: LoadedToday | null;
  items: TodayItem[];
  setItems: Dispatch<SetStateAction<TodayItem[]>>;
  /** Today needs the workspace and Inbox to exist; the shell alone never creates them. */
  requestBootstrap: () => void;
  reload: () => void;
}

const TodayDataContext = createContext<TodayDataValue | null>(null);

/**
 * One load of the workspace's work items, shared by the Today page and the shell (sidebar
 * counters), so the counters never cost a second fan-out over every project. The shell reads
 * without ever creating anything; the Today page asks for first-run setup.
 */
export function TodayDataProvider({
  children,
  refreshKey = '',
}: {
  children: ReactNode;
  /** Changes when the storage provider changes, to load again. */
  refreshKey?: string;
}) {
  const [result, setResult] = useState<{
    key: string;
    data: LoadedToday | null;
    error: string;
  } | null>(null);
  const [items, setItems] = useState<TodayItem[]>([]);
  const [bootstrap, setBootstrap] = useState(false);
  const [token, setToken] = useState(0);
  const wantsBootstrap = useRef(false);
  const latest = useRef(result);
  const requestKey = `${bootstrap}|${token}|${refreshKey}`;

  useEffect(() => {
    let current = true;
    const load = bootstrap
      ? loadTodayData({ bootstrap: true, dependencies: true })
      : loadTodayData({ bootstrap: false, dependencies: true });
    void load
      .then((loaded) => {
        if (!current) return;
        const next = { key: requestKey, data: loaded, error: '' };
        latest.current = next;
        setResult(next);
        setItems(loaded?.items ?? []);
        // Nothing to read yet and Today is open: set the workspace and Inbox up.
        if (!loaded && wantsBootstrap.current && !bootstrap) setBootstrap(true);
      })
      .catch((cause: unknown) => {
        if (!current) return;
        const next = {
          key: requestKey,
          data: null,
          error: cause instanceof Error ? cause.message : 'Unable to load Today.',
        };
        latest.current = next;
        setResult(next);
      });
    return () => {
      current = false;
    };
  }, [bootstrap, requestKey]);

  // Switching workspace loads that workspace's work.
  useEffect(() => {
    const onChange = (event: Event) => {
      // Our own first-run setup announces the workspace it chose; that is not a switch.
      if ((event as CustomEvent<{ source?: string }>).detail?.source === 'today-bootstrap') return;
      setToken((value) => value + 1);
    };
    window.addEventListener('forge:active-workspace-change', onChange);
    return () => window.removeEventListener('forge:active-workspace-change', onChange);
  }, []);

  const requestBootstrap = useCallback(() => {
    wantsBootstrap.current = true;
    if (latest.current && !latest.current.data && !latest.current.error) setBootstrap(true);
  }, []);
  const reload = useCallback(() => setToken((value) => value + 1), []);

  const status: Status =
    !result || result.key !== requestKey ? 'loading' : result.error ? 'error' : 'ready';
  const value = useMemo<TodayDataValue>(
    () => ({
      status,
      error: result?.error ?? '',
      data: status === 'ready' ? (result?.data ?? null) : null,
      items,
      setItems,
      requestBootstrap,
      reload,
    }),
    [status, result, items, requestBootstrap, reload],
  );
  return <TodayDataContext.Provider value={value}>{children}</TodayDataContext.Provider>;
}

export function useTodayData(): TodayDataValue {
  const value = useContext(TodayDataContext);
  if (!value) throw new Error('useTodayData must be used within TodayDataProvider');
  return value;
}

export interface TodayCounts {
  /** Work of the day: overdue, in progress and for today, still open. */
  today: number;
  /** Inbox items that have no Epic yet. */
  inbox: number;
  /** Work waiting for verification. */
  review: number;
}

/** Counters for the shell, from the data already loaded; null until it is available. */
export function useTodayCounts(): TodayCounts | null {
  const context = useContext(TodayDataContext);
  const items = context?.items;
  const data = context?.data;
  const ready = context?.status === 'ready' && !!data;
  const inboxProjectId = data?.target.project.id ?? null;
  return useMemo(() => {
    if (!ready || !items) return null;
    const todayIso = formatLocalDate(new Date());
    const sections = focusSections(items, todayIso);
    const viewContext: ViewContext = {
      todayIso,
      dependencies: [],
      inboxProjectId,
    };
    return {
      today: sections.overdue.length + sections.progress.length + sections.today.length,
      inbox: entriesForView('unorganized', items, viewContext).length,
      review: entriesForView('verify', items, viewContext).length,
    };
  }, [ready, items, inboxProjectId]);
}
