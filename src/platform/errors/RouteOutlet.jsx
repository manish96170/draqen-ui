import { Outlet, useRoute } from '@/platform/router/react.jsx';
import { RouteBoundary } from './RouteBoundary.jsx';
import { ErrorFallback } from './ErrorFallback.jsx';
import { errorDetail } from './report.js';

const chunkError = Object.assign(new Error('page chunk could not be loaded'), {
  name: 'ChunkLoadError',
});

/** The route fallback for a page whose chunk failed to load: only Reload helps, so no retry button. */
function ChunkFailed() {
  const { routeId } = useRoute();
  const detail = errorDetail(chunkError, { boundary: 'route', fatal: false, routeId });
  return <ErrorFallback error={chunkError} reset={() => {}} detail={detail} />;
}

/**
 * The router `Outlet` inside a `RouteBoundary`: the one element the shell mounts for pages. A page chunk that
 * fails to load renders the route fallback in place of the page.
 * @param {import('react').ComponentProps<typeof Outlet>} props
 */
export const RouteOutlet = ({ slots, ...props }) => (
  <RouteBoundary>
    <Outlet slots={{ chunk_failed: <ChunkFailed />, ...slots }} {...props} />
  </RouteBoundary>
);
