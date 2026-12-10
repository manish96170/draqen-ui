import { Link, useRoute } from '@/platform/router/react.jsx';
import { lazy, Suspense } from 'react';
import { useI18n, useNamespaces, useT } from '@/platform/i18n/react.js';

// The menus are React Aria widgets: they stay out of the first-load bundle and load right after the first render.
const Menus = lazy(() => import('@/platform/menus/Menus.jsx'));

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
                {
                  // i18n-key: shell.sidebar.nav.aria
                  t(item.labelKey)
                }
              </Link>
            </li>
          ))}
      </ul>
    </section>
  );
}

/**
 * Sidebar landmark: the registry nav items per group, then the settings slot at the bottom.
 * @param {{ nav: import('../nav.js').ShellNav, id: string, open: boolean,
 *   settings?: import('react').ReactNode, commands?: import('@/platform/command/registry.js').CommandRegistry }} props
 * The workspace menu is at the top and the user menu at the bottom; both wait for the app services (`commands`).
 */
export function Sidebar({ nav, id, open, settings, commands }) {
  const t = useT();
  useNamespaces(nav.namespaces);
  const settingsNode =
    settings ??
    (nav.settingsTo ? (
      <Link className="dq-nav-link" to={nav.settingsTo}>
        {t('shell.sidebar.settings.label')}
      </Link>
    ) : null);
  return (
    <nav
      id={id}
      data-dq-slot="sidebar"
      data-open={open ? '' : undefined}
      aria-label={t('shell.sidebar.nav.aria')}
    >
      {commands ? (
        <Suspense fallback={null}>
          <Menus kind="top" commands={commands} settingsTo={nav.settingsTo} />
        </Suspense>
      ) : null}
      <div className="dq-sidebar-body">
        {nav.groups.map((group) => (
          <NavGroupView key={group.group} group={group} id={id} />
        ))}
      </div>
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
