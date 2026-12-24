import { lazy, Suspense, useId } from 'react';
import { ChordHint } from '@/platform/keymap/ChordHint.jsx';
import { ShortcutHelpHost } from '@/platform/chrome/ShortcutHelpHost.jsx';
import { CommandRegistryContext } from '@/platform/command-context/use-command-context.js';
import { CommandMenuHost } from '@/platform/command/CommandMenuHost.jsx';
import { RouteOutlet } from '@/platform/errors/RouteOutlet.jsx';
import { useT } from '@/platform/i18n/react.js';
import { Sidebar } from './Sidebar/Sidebar.jsx';
import { TopBar } from './TopBar/TopBar.jsx';
import { useNavDrawer } from './use-nav-drawer.js';
import { useShellNav } from './use-shell-nav.js';

// React Aria widgets are lazy: the shell chunk stays small and widgets load on first use.
const ProbeDialog = lazy(() => import('./ProbeDialog.jsx'));

/**
 * @typedef {{ topBar?: import('react').ReactNode, settings?: import('react').ReactNode,
 *   footer?: import('react').ReactNode }} ShellSlots
 * `topBar` fills the end of the top bar, `settings` the bottom of the sidebar (default: a link to the first
 * settings page of the registry), `footer` the footer (the footer is hidden while the slot is empty).
 */

/** @param {{ debug: boolean }} props */
const Probe = ({ debug }) =>
  debug ? (
    <Suspense fallback={null}>
      <ProbeDialog />
    </Suspense>
  ) : null;

/** @param {{ children?: import('react').ReactNode }} props */
function ShellFooter({ children }) {
  const t = useT();
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: footer is a contentinfo landmark and may be labelled
    <footer
      data-dq-slot="footer"
      hidden={!children}
      aria-label={children ? t('shell.footer.aria') : undefined}
    >
      {children}
    </footer>
  );
}

/** The routed page, with the command registry available to its features. @param {{ commands?: import('@/platform/command/registry.js').CommandRegistry }} props */
function Outlet({ commands }) {
  return (
    <CommandRegistryContext.Provider value={commands ?? null}>
      <RouteOutlet />
    </CommandRegistryContext.Provider>
  );
}

/** Chord hint, command menu and shortcut help: the keyboard layer of the shell. @param {{ commands: import('@/platform/command/registry.js').CommandRegistry, namespaces?: () => string[], describe?: (id: string) => import('@/platform/chrome/shortcut-help-model.js').ActionInfo | undefined }} props */
function Overlays({ commands, namespaces, describe }) {
  return (
    <>
      <ChordHint />
      <CommandMenuHost registry={commands} namespaces={namespaces} />
      <ShortcutHelpHost commands={commands} describe={describe} namespaces={namespaces} />
    </>
  );
}

/**
 * App frame: top bar, sidebar fed by the registry nav items, main outlet and footer slot.
 * `debug` renders a probe dialog used by the e2e suite (overlay and focus-trap check).
 * @param {{ mode: string, mount: string, debug: boolean, slots?: ShellSlots,
 *   nav?: import('./nav.js').ShellNav, commands?: import('@/platform/command/registry.js').CommandRegistry,
 *   namespaces?: () => string[], layoutStore?: import('./Sidebar/layout-store.js').LayoutStore,
 *   describe?: (id: string) => import('@/platform/chrome/shortcut-help-model.js').ActionInfo | undefined }} props
 */
export function Shell({
  mode,
  mount,
  debug,
  slots = {},
  nav,
  commands,
  namespaces,
  describe,
  layoutStore,
}) {
  const own = useShellNav();
  const navId = `${useId()}-nav`;
  const drawer = useNavDrawer();
  return (
    <div
      className="dq-app"
      data-dq-shell
      data-dq-mode={mode}
      data-dq-mount={mount}
      ref={drawer.appRef}
    >
      <TopBar
        navId={navId}
        navOpen={drawer.open}
        onToggleNav={drawer.toggle}
        onSkip={drawer.skip}
        toggleRef={drawer.toggleRef}
        commands={commands}
      >
        {slots.topBar}
      </TopBar>
      <Sidebar
        nav={nav ?? own}
        id={navId}
        open={drawer.open}
        settings={slots.settings}
        commands={commands}
        store={layoutStore}
      />
      <main data-dq-slot="main" id="main" ref={drawer.mainRef} tabIndex={-1}>
        <Outlet commands={commands} />
        <Probe debug={debug} />
      </main>
      <ShellFooter>{slots.footer}</ShellFooter>
      {commands ? (
        <Overlays commands={commands} namespaces={namespaces} describe={describe} />
      ) : null}
    </div>
  );
}
