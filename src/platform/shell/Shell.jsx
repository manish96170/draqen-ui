import { lazy, Suspense } from 'react';
import { RouteOutlet } from '@/platform/errors/RouteOutlet.jsx';

// React Aria widgets are lazy: the shell chunk stays small and widgets load on first use.
const ProbeDialog = lazy(() => import('./ProbeDialog.jsx'));

/**
 * Skeleton only: slot regions with data attributes. Real header, sidebar and pages come later.
 * `debug` renders a probe dialog used by the e2e suite (overlay and focus-trap check).
 * @param {{ mode: string, mount: string, debug: boolean }} props
 */
export function Shell({ mode, mount, debug }) {
  return (
    <div className="dq-app" data-dq-shell data-dq-mode={mode} data-dq-mount={mount}>
      <header data-dq-slot="header" />
      <nav data-dq-slot="sidebar" aria-label="Sidebar" />
      <main data-dq-slot="main">
        <RouteOutlet />
        {debug ? (
          <Suspense fallback={null}>
            <ProbeDialog />
          </Suspense>
        ) : null}
      </main>
      <footer data-dq-slot="footer" />
    </div>
  );
}
