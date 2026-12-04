import { Navigate, useSearchParams } from 'react-router-dom';
import { TodayPage } from '../../features/today';
import { legacyViewRoute } from './destinations';

/** `/`: Today, unless the link is an earlier `?view=` that has its own page now. */
export function TodayRoute() {
  const [params] = useSearchParams();
  const target = legacyViewRoute(params.get('view'));
  if (target) return <Navigate to={target} replace />;
  return <TodayPage />;
}
