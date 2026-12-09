import { ErrorBoundary } from './ErrorBoundary.jsx';
import { ErrorFallback } from './ErrorFallback.jsx';
import { ErrorReportContext } from './context.js';

/**
 * Outermost boundary: a crash here is fatal for the app. Provides the reporter every inner boundary uses.
 * @param {{ onError: import('./context.js').ErrorReporter, children?: import('react').ReactNode }} props
 */
export function RootBoundary({ onError, children }) {
  return (
    <ErrorReportContext.Provider value={onError}>
      <ErrorBoundary boundary="app" fatal fallback={(p) => <ErrorFallback {...p} />}>
        {children}
      </ErrorBoundary>
    </ErrorReportContext.Provider>
  );
}
