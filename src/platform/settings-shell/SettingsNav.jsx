import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useNamespaces, useT } from '@/platform/i18n/react.js';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import { resolveSettingsNav } from './model.js';
import { namespaces, settingsPages } from './pages.js';
import SettingsGroups from './SettingsGroups.jsx';

/** @param {string} query @param {number} total @param {ReturnType<typeof useT>} t */
function useResultCount(query, total, t) {
  const [count, setCount] = useState('');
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
  return count;
}

/** @param {{ active: string }} props */
export default function SettingsNav({ active }) {
  useNamespaces(['prefs', ...namespaces]);
  const t = useT();
  const session = useSelector(selectSession);
  const [query, setQuery] = useState('');
  const id = useId();
  const searchRef = useRef(/** @type {HTMLInputElement | null} */ (null));
  const focusedEntry = useRef(/** @type {HTMLElement | null} */ (null));
  const groups = resolveSettingsNav({ pages: settingsPages(t), session, query });
  const count = useResultCount(
    query,
    groups.reduce((sum, group) => sum + group.entries.length, 0),
    t,
  );
  useLayoutEffect(() => {
    if (focusedEntry.current && !focusedEntry.current.isConnected) {
      focusedEntry.current = null;
      searchRef.current?.focus();
    }
  });
  return (
    <nav
      className="dq-settings__nav"
      aria-label={t('shell.settings.aria')}
      onFocusCapture={(e) => {
        focusedEntry.current = e.target.closest('li') ? e.target : null;
      }}
      onBlurCapture={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          focusedEntry.current = null;
      }}
    >
      <search>
        <label htmlFor={id}>{t('shell.settings.search')}</label>
        <input
          ref={searchRef}
          id={id}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </search>
      <p role="status">{count}</p>
      <SettingsGroups groups={groups} active={active} />
    </nav>
  );
}
