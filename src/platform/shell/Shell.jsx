import { lazy, Suspense } from 'react';
import { Outlet } from '@/platform/router/react.jsx';
import { ChordHint } from '@/platform/keymap/ChordHint.jsx';
import { CommandMenuHost } from '@/platform/command/CommandMenuHost.jsx';

// React Aria widgets are lazy: the shell chunk stays small and widgets load on first use.
const ProbeDialog = lazy(() => import('./ProbeDialog.jsx'));

/**
 * Skeleton only: slot regions with data attributes. Real header, sidebar and pages come later.
 * `debug` renders a probe dialog used by the e2e suite (overlay and focus-trap check).
 * @param {{ mode: string, mount: string, debug: boolean,
 *   commands: import('@/platform/command/registry.js').CommandRegistry,
 *   namespaces?: () => string[] }} props
 */
export function Shell({ mode, mount, debug, commands, namespaces }) {
  return (
    <div className="dq-app" data-dq-shell data-dq-mode={mode} data-dq-mount={mount}>
      <header data-dq-slot="header" />
      <nav data-dq-slot="sidebar" aria-label="Sidebar" />
      <main data-dq-slot="main">
        <Outlet />
        {debug ? (
          <Suspense fallback={null}>
            <ProbeDialog />
          </Suspense>
        ) : null}
      </main>
      <footer data-dq-slot="footer">
        <ChordHint />
      </footer>
      <CommandMenuHost registry={commands} namespaces={namespaces} />
    </div>
  );
}
