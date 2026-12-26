import { useEffect, useId, useState } from 'react';
import { useNamespaces, useT } from '@/platform/i18n/react.js';
import { Link, useRoute } from '@/platform/router/react.jsx';
import { useBreakpoint } from '@/platform/responsive/useBreakpoint.js';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import { resolveSettingsNav } from './model.js';
import { namespaces, settingsPages } from './pages.js';
import css from './settings.css?dq';

/** @param {any} page @param {string} path @param {string} active */
const isCurrent = (page, path, active) =>
  page.id === 'preferences'
    ? (path === '/settings' || path.startsWith('/preferences')) &&
      !['notifications', 'shortcuts'].includes(active)
    : page.id === 'notifications' || page.id === 'shortcuts'
      ? active === page.id
      : path === page.path;

/** @param {{ children: import('react').ReactNode, active: string }} props */
export default function SettingsShell({ children, active }) {
  useInstallStyles('settings-shell', css);
  useNamespaces(['prefs', ...namespaces]);
  const t = useT();
  const session = useSelector(selectSession);
  const { path } = useRoute();
  const [query, setQuery] = useState('');
  const [count, setCount] = useState('');
  const id = useId();
  const groups = resolveSettingsNav({ pages: settingsPages(t), session, query });
  const total = groups.reduce((sum, group) => sum + group.entries.length, 0);
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setCount(
          query
            ? total
              ? t('shell.settings.results', { count: total })
              : t('shell.settings.empty')
            : '',
        ),
      300,
    );
    return () => clearTimeout(timer);
  }, [query, t, total]);
  const phone = useBreakpoint() === 'phone';
  return (
    <div className="dq-settings" data-phone={phone ? '' : undefined}>
      <nav className="dq-settings__nav" aria-label={t('shell.settings.aria')}>
        <search>
          <label htmlFor={id}>{t('shell.settings.search')}</label>
          <input id={id} type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </search>
        <p role="status">{count}</p>
        {groups.map((group) => (
          <section key={group.id}>
            <h2>
              {
                // i18n-key: shell.settings.group.personal, shell.settings.group.issues, shell.settings.group.projects, shell.settings.group.features, shell.settings.group.integrations, shell.settings.group.administration, shell.settings.group.teams
                t(`shell.settings.group.${group.id}`)
              }
            </h2>
            <ul>
              {group.entries.map((page) => (
                <li key={page.id}>
                  {page.locked ? (
                    <span>
                      {page.label} {t('shell.settings.locked')}
                    </span>
                  ) : (
                    <Link
                      to={page.path}
                      aria-current={isCurrent(page, path, active) ? 'page' : undefined}
                    >
                      {page.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <div className="dq-settings__content">{children}</div>
    </div>
  );
}
