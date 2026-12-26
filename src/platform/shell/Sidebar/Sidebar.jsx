import { Link, useRoute } from '@/platform/router/react.jsx';
import { SETTINGS_PATH } from '@/platform/router/paths.js';
import { lazy, Suspense, useMemo, useState } from 'react';
import { useI18n, useNamespaces, useT } from '@/platform/i18n/react.js';
import { defaultLayoutStore, useLayout, useLayoutError } from './layout-store.js';
import { resolveSidebar } from './resolve.js';
import { toSidebarNav, visibleGroups } from './to-sidebar-nav.js';

// The menus are React Aria widgets: they stay out of the first-load bundle and load right after the first render.
const Menus = lazy(() => import('@/platform/menus/Menus.jsx'));
const Customize = lazy(() => import('./Customize.jsx'));

/** Link text, in a span the tablet rail shrinks to its initial (manifests carry no icon). @param {{ label: string }} props */
export function NavText({ label }) {
  return <span className="dq-nav-text">{label}</span>;
}

/**
 * One nav group: optional heading, then its links. An item waits for its namespace (no raw keys
 * flash by); an unknown group renders without a heading. The current page gets `aria-current`.
 * @param {{ group: import('../nav.js').NavGroup, id: string }} props
 */
function NavGroupView({ group: { group, items }, id }) {
  const t = useT();
  const i18n = useI18n();
  const { routeId } = useRoute();
  const headingKey = `shell.sidebar.group.${group}`;
  // i18n-key: shell.sidebar.group.personal, shell.sidebar.group.workspace, shell.sidebar.group.teams, shell.sidebar.group.admin
  const heading = i18n.has(headingKey) ? t(headingKey) : null;
  const headingId = `${id}-g-${group}`;
  return (
    <section className="dq-nav-group" aria-labelledby={heading ? headingId : undefined}>
      {heading ? (
        <h2 id={headingId} className="dq-nav-heading">
          {heading}
        </h2>
      ) : null}
      <ul className="dq-nav-list">
        {items
          .filter((item) => i18n.has(item.labelKey))
          .map((item) => (
            <li key={item.id}>
              <Link
                className="dq-nav-link"
                to={item.to}
                aria-current={item.routeId === routeId ? 'page' : undefined}
              >
                {/* Labels are the labelKey of the feature manifests, checked by the registry generator. */}
                <NavText
                  // i18n-key: shell.sidebar.nav.aria
                  label={t(item.labelKey)}
                />
              </Link>
            </li>
          ))}
      </ul>
    </section>
  );
}

/**
 * Resolved groups from the cached nav plus the user layout, with the customise toggle.
 * @param {{ nav: import('../nav.js').ShellNav, id: string, store?: import('./layout-store.js').LayoutStore }} props
 */
function SidebarBody({ nav, id, store }) {
  const t = useT();
  const layoutStore = store ?? defaultLayoutStore();
  const layout = useLayout(layoutStore);
  const failed = useLayoutError(layoutStore);
  const [editing, setEditing] = useState(false);
  const sidebar = useMemo(() => resolveSidebar(toSidebarNav(nav), null, layout), [nav, layout]);
  return (
    <>
      <div className="dq-sidebar-body">
        {editing ? (
          <Suspense fallback={null}>
            <Customize
              sidebar={sidebar}
              layout={layout}
              onChange={layoutStore.set}
              onReset={() => layoutStore.set(null)}
            />
          </Suspense>
        ) : (
          visibleGroups(sidebar).map((group) => (
            <NavGroupView key={group.group} group={group} id={id} />
          ))
        )}
      </div>
      <p className="dq-nav-note" role="status">
        {failed ? t('shell.sidebar.customize.failed.message') : ''}
      </p>
      {nav.groups.length ? (
        <button
          type="button"
          className="dq-nav-link"
          aria-pressed={editing}
          onClick={() => setEditing((v) => !v)}
        >
          {editing
            ? t('shell.sidebar.customize.done.label')
            : t('shell.sidebar.customize.start.label')}
        </button>
      ) : null}
    </>
  );
}

/**
 * Sidebar landmark: the registry nav items per group, then the settings slot at the bottom.
 * @param {{ nav: import('../nav.js').ShellNav, id: string, open: boolean,
 *   settings?: import('react').ReactNode, commands?: import('@/platform/command/registry.js').CommandRegistry,
 *   store?: import('./layout-store.js').LayoutStore, variant?: 'drawer' }} props
 * The workspace menu is at the top and the user menu at the bottom; both wait for the app services (`commands`).
 * `variant="drawer"` is the phone drawer content: no grid slot, and the menu host lives in the phone layout.
 */
export function Sidebar({ nav, id, open, settings, commands, store, variant }) {
  const t = useT();
  useNamespaces(nav.namespaces);
  const settingsNode = settings ?? (
    <Link className="dq-nav-link" to={SETTINGS_PATH}>
      <NavText label={t('shell.sidebar.settings.label')} />
    </Link>
  );
  return (
    <nav
      id={id}
      className={variant ? 'dq-sidebar-drawer' : undefined}
      data-dq-slot={variant ? undefined : 'sidebar'}
      data-open={open && !variant ? '' : undefined}
      aria-label={t('shell.sidebar.nav.aria')}
    >
      {commands ? (
        <Suspense fallback={null}>
          <Menus
            kind={variant ? 'workspace' : 'top'}
            commands={commands}
            settingsTo={SETTINGS_PATH}
          />
        </Suspense>
      ) : null}
      <SidebarBody nav={nav} id={id} store={store} />
      {settingsNode ? (
        <div className="dq-sidebar-bottom" data-dq-slot-content="settings">
          {settingsNode}
        </div>
      ) : null}
      {commands ? (
        <Suspense fallback={null}>
          <Menus kind="bottom" />
        </Suspense>
      ) : null}
    </nav>
  );
}
