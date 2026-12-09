import { ErrorBoundary } from './ErrorBoundary.jsx';
import { ErrorFallback } from './ErrorFallback.jsx';

/**
 * Feature-level boundary for a widget (peek, sidebar block): the page around it keeps working.
 * @param {{ resetKeys?: readonly unknown[], children?: import('react').ReactNode }} props
 */
export function PanelBoundary({ resetKeys, children }) {
  return (
    <ErrorBoundary
      boundary="panel"
      resetKeys={resetKeys}
      fallback={(p) => <ErrorFallback {...p} />}
    >
      {children}
    </ErrorBoundary>
  );
}

/**
 * @template {object} P @param {import('react').ComponentType<P>} Component
 * @returns {import('react').FunctionComponent<P>}
 */
export function withPanelBoundary(Component) {
  /** @type {import('react').FunctionComponent<P>} */
  const Wrapped = (props) => (
    <PanelBoundary>
      <Component {...props} />
    </PanelBoundary>
  );
  Wrapped.displayName = `withPanelBoundary(${Component.displayName ?? Component.name ?? 'Component'})`;
  return Wrapped;
}
