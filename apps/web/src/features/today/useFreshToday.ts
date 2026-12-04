import { useEffect, useState } from 'react';
import { useTodayData } from './TodayDataProvider';

/**
 * The shared workspace data, read again each time a decision page (Review, Insights) is entered:
 * work moves on Boards and detail pages, which do not touch this shared copy. The page keeps
 * showing what it has while the new read is in flight, so there is no loading flash on return.
 * `loading` is true only until the first read answers.
 */
export function useFreshToday() {
  const today = useTodayData();
  const [readyOnEntry] = useState(() => today.status === 'ready' && !!today.data);
  // Settled once the first read answered (even when the workspace has no Inbox yet).
  const [settled, setSettled] = useState(today.status !== 'loading');
  if (!settled && today.status !== 'loading') setSettled(true);
  const { reload } = today;
  useEffect(() => {
    if (readyOnEntry) reload();
  }, [reload, readyOnEntry]);
  return { today, loading: !settled };
}
