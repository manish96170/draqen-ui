import { lazy, Suspense, useId } from 'react';
import { ChordHint } from '@/platform/keymap/ChordHint.jsx';
import { ShortcutHelpHost } from '@/platform/chrome/ShortcutHelpHost.jsx';
import { CommandRegistryContext } from '@/platform/command-context/use-command-context.js';
import { CommandMenuHost } from '@/platform/command/CommandMenuHost.jsx';
import { openers } from '@/platform/command/open-signal.js';
import { RouteOutlet } from '@/platform/errors/RouteOutlet.jsx';
import { useBreakpoint } from '@/platform/responsive/useBreakpoint.js';
import { useT } from '@/platform/i18n/react.js';
import { BottomSlot } from './BottomSlot.jsx';
import { HistoryProvider } from './history-context.jsx';
import { Sidebar } from './Sidebar/Sidebar.jsx';
import { TopBar } from './TopBar/TopBar.jsx';
import { useNavDrawer } from './use-nav-drawer.js';
import { useShellNav } from './use-shell-nav.js';

// React Aria widgets are lazy: the shell chunk stays small and widgets load on first use.
const ProbeDialog = lazy(() => import('./ProbeDialog.jsx'));
// The customer frame only loads for customers and guests.
const CustomerLayout = lazy(() => import('./layouts/CustomerLayout.jsx'));
// The phone frame (bottom bar and navigation drawer) only loads on a phone.
const PhoneLayout = lazy(() => import('@/platform/responsive/layouts/PhoneLayout.jsx'));

/**
 * @typedef {{ topBar?: import('react').ReactNode, settings?: import('react').ReactNode,
 *   footer?: import('react').ReactNode, bottom?: import('react').ReactNode }} ShellSlots
 * `bottom` replaces the phone bottom bar (F26-U23: the shell fills it by itself on a phone). `topBar` fills the end of the top bar, `settings` the bottom of the sidebar (default: a link to the first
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

/** The routed page, with the command registry available to its features. `slots` fill the outlet's status screens. @param {{ commands?: import('@/platform/command/registry.js').CommandRegistry, slots?: import('react').ComponentProps<typeof RouteOutlet>['slots'] }} props */
function Outlet({ commands, slots }) {
  return (
    <CommandRegistryContext.Provider value={commands ?? null}>
      <RouteOutlet slots={slots} />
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
 * Staff frame: top bar, sidebar fed by the registry nav items, main outlet and footer slot.
 * @param {{ mode: string, mount: string, debug: boolean, slots?: ShellSlots,
 *   nav?: import('./nav.js').ShellNav, commands?: import('@/platform/command/registry.js').CommandRegistry,
 *   namespaces?: () => string[], layoutStore?: import('./Sidebar/layout-store.js').LayoutStore,
 *   describe?: (id: string) => import('@/platform/chrome/shortcut-help-model.js').ActionInfo | undefined }} props
 */
function StaffShell({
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
  const phone = useBreakpoint() === 'phone';
  const shellNav = nav ?? own;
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
      {phone ? null : (
        <Sidebar
          nav={shellNav}
          id={navId}
          open={drawer.open}
          settings={slots.settings}
          commands={commands}
          store={layoutStore}
        />
      )}
      <main data-dq-slot="main" id="main" ref={drawer.mainRef} tabIndex={-1}>
        <Outlet commands={commands} />
        <Probe debug={debug} />
      </main>
      <ShellFooter>{slots.footer}</ShellFooter>
      <BottomSlot phone={phone} custom={slots.bottom}>
        <PhoneLayout
          bar={!slots.bottom}
          nav={shellNav}
          navId={navId}
          drawer={drawer}
          settings={slots.settings}
          commands={commands}
          store={layoutStore}
          onSearch={() => commands && openers.get(commands)?.()}
        />
      </BottomSlot>
      {commands && <Overlays commands={commands} namespaces={namespaces} describe={describe} />}
    </div>
  );
}

/**
 * App frame. `layout` picks the staff frame (default) or the customer frame (F26 9.8.4); both record the
 * navigation history. `debug` renders a probe dialog used by the e2e suite (overlay and focus-trap check).
 * @param {import('react').ComponentProps<typeof StaffShell> & { layout?: 'staff' | 'customer',
 *   historyKv?: import('./history-store.js').Kv }} props
 */
export function Shell({ layout = 'staff', historyKv, ...props }) {
  return (
    <HistoryProvider kv={historyKv}>
      {layout === 'customer' ? <CustomerShell {...props} /> : <StaffShell {...props} />}
    </HistoryProvider>
  );
}

// The portal routes belong to the portal features; until one registers a tab's route the tab shows Not found.
const NotFound = lazy(() => import('./layouts/NotFound.jsx'));
const CUSTOMER_SLOTS = {
  notfound: (
    <Suspense fallback={null}>
      <NotFound />
    </Suspense>
  ),
};

/** @param {import('react').ComponentProps<typeof StaffShell>} props */
function CustomerShell({ mode, mount, slots, commands, namespaces, describe }) {
  return (
    <Suspense fallback={null}>
      <CustomerLayout
        mode={mode}
        mount={mount}
        slots={slots}
        commands={commands}
        footer={<ShellFooter>{slots?.footer}</ShellFooter>}
        overlays={(limited) => (
          <Overlays commands={limited} namespaces={namespaces} describe={describe} />
        )}
      >
        <Outlet commands={commands} slots={CUSTOMER_SLOTS} />
      </CustomerLayout>
    </Suspense>
  );
}
