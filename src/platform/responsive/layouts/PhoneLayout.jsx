import { lazy, Suspense, useCallback } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useRoute } from '@/platform/router/react.jsx';
import { SETTINGS_PATH } from '@/platform/router/paths.js';
import { Sidebar } from '@/platform/shell/Sidebar/Sidebar.jsx';
import { Drawer } from '@/ui-kit/components/Drawer/index.jsx';
import { BottomTabs } from '../BottomTabs.jsx';
import { isCurrent, staffTabs } from '../staff-tabs.js';
import { useEdgeSwipe } from '../use-edge-swipe.js';

// The shortcuts, command entries and dialogs of the menus: the sidebar's own copy only exists while the drawer is open.
const Menus = lazy(() => import('@/platform/menus/Menus.jsx'));

/**
 * Staff phone layout (F26 9.11): the bottom bar and the sidebar as a start-side Drawer. The Drawer opens from the
 * Menu tab, the top bar button (both have a visible control, WCAG 2.5.1 and 2.5.7) and by an edge swipe. It is
 * modal: the page behind is inert and scroll-locked, Escape closes only it and focus returns to where it was.
 * @param {{ bar?: boolean, nav: import('@/platform/shell/nav.js').ShellNav, navId: string, drawer: ReturnType<typeof import('@/platform/shell/use-nav-drawer.js').useNavDrawer>,
 *   settings?: import('react').ReactNode, commands?: import('@/platform/command/registry.js').CommandRegistry,
 *   store?: import('@/platform/shell/Sidebar/layout-store.js').LayoutStore, onSearch: () => void }} props
 */
export default function PhoneLayout({
  bar = true,
  nav,
  navId,
  drawer,
  settings,
  commands,
  store,
  onSearch,
}) {
  const t = useT();
  const { path } = useRoute();
  const { open, setOpen, toggleRef, appRef } = drawer;
  const swipeOpen = useCallback(() => {
    toggleRef.current?.focus({ preventScroll: true });
    setOpen(true);
  }, [toggleRef, setOpen]);
  useEdgeSwipe(appRef, swipeOpen, !open);
  const items = staffTabs(nav).map((tab) => ({
    ...tab,
    // i18n-key: shell.tabs.inbox.label, shell.tabs.my_issues.label, shell.tabs.search.label, shell.tabs.create.label, shell.tabs.menu.label
    label: t(`shell.tabs.${tab.id}.label`),
    current: isCurrent(path, tab.to),
    expanded: tab.id === 'menu' ? open : undefined,
    onPress: tab.id === 'search' ? onSearch : tab.id === 'menu' ? () => setOpen(true) : undefined,
  }));
  return (
    <>
      {bar ? <BottomTabs items={items} label={t('shell.tabs.aria')} /> : null}
      {commands ? (
        <Suspense fallback={null}>
          <Menus kind="host" commands={commands} settingsTo={SETTINGS_PATH} />
        </Suspense>
      ) : null}
      <Drawer open={open} onOpenChange={setOpen} side="start" title={t('shell.drawer.nav.title')}>
        <Sidebar
          variant="drawer"
          nav={nav}
          id={navId}
          open={open}
          settings={settings}
          commands={commands}
          store={store}
        />
      </Drawer>
    </>
  );
}
