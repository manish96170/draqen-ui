import { useRoute } from '@/platform/router/react.jsx';
import { ErrorBoundary } from './ErrorBoundary.jsx';
import { ErrorFallback } from './ErrorFallback.jsx';

/**
 * Keeps the shell alive when a page throws. Navigating elsewhere clears the error; "Try again" re-renders.
 * @param {{ children?: import('react').ReactNode }} props
 */
export function RouteBoundary({ children }) {
  const { routeId, path, search } = useRoute();
  return (
    <ErrorBoundary
      boundary="route"
      routeId={routeId}
      resetKeys={[routeId, path, search]}
      fallback={(p) => <ErrorFallback {...p} />}
    >
      {children}
    </ErrorBoundary>
  );
}
