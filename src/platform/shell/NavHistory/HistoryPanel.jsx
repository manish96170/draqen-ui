import { useId, useState } from 'react';
import { Link, useRoute } from '@/platform/router/react.jsx';
import { useFormat, useT } from '@/platform/i18n/react.js';
import { TabPanel, Tabs } from '@/ui-kit';
import { POPOVER_RECENTS } from '../history-store.js';
import { moveFocus } from './roving.js';

/** @param {{ at: number }} p */
const When = ({ at }) => {
  const fmt = useFormat();
  return <span className="dq-history__when">{fmt.relativeTo(at)}</span>;
};

/** @param {{ label: string, empty: string, children: import('react').ReactNode[] }} props */
function List({ label, empty, children }) {
  if (!children.length) return <p className="dq-history__empty">{empty}</p>;
  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: arrow keys move focus between the entries of the list
    <ul className="dq-history__list" aria-label={label} onKeyDown={moveFocus}>
      {children}
    </ul>
  );
}

/** @param {{ entries: readonly import('../history-store.js').Entry[], close: () => void }} props */
function Recents({ entries, close }) {
  const t = useT();
  const { path } = useRoute();
  return (
    <List label={t('shell.history.recent.list.aria')} empty={t('shell.history.recent.empty')}>
      {entries.slice(0, POPOVER_RECENTS).map((e, i) => (
        <li key={e.path}>
          <Link
            to={e.path}
            className="dq-history__item"
            aria-current={e.path === path ? 'page' : undefined}
            tabIndex={i === 0 ? 0 : -1}
            onClick={close}
          >
            <span className="dq-history__title">{e.title || e.path}</span>
            <When at={e.at} />
          </Link>
        </li>
      ))}
    </List>
  );
}

/** Newest first; the entry at the current index is the page the user is on. @param {{ stack: readonly import('../history-store.js').Entry[], index: number, go: (i: number) => void }} props */
function Session({ stack, index, go }) {
  const t = useT();
  const order = stack.map((e, i) => ({ e, i })).reverse();
  return (
    <List label={t('shell.history.session.list.aria')} empty={t('shell.history.session.empty')}>
      {order.map(({ e, i }, n) => (
        <li key={`${i}-${e.path}`}>
          <button
            type="button"
            className="dq-history__item"
            aria-current={i === index ? 'page' : undefined}
            tabIndex={n === 0 ? 0 : -1}
            onClick={() => go(i)}
          >
            <span className="dq-history__title">{e.title}</span>
            <When at={e.at} />
          </button>
        </li>
      ))}
    </List>
  );
}

/**
 * The content of the clock popover: Tabs between the recently opened issues and the pages of this session.
 * @param {{ snap: import('../history-store.js').HistorySnapshot, go: (i: number) => void, close: () => void }} props
 */
export function HistoryPanel({ snap, go, close }) {
  const t = useT();
  const idBase = useId();
  const [tab, setTab] = useState('recent');
  const items = [
    { id: 'recent', label: t('shell.history.recent.tab') },
    { id: 'session', label: t('shell.history.session.tab') },
  ];
  return (
    <div className="dq-history__panel">
      <Tabs
        items={items}
        value={tab}
        onChange={setTab}
        label={t('shell.history.tabs.aria')}
        idBase={idBase}
      />
      <TabPanel id="recent" value={tab} idBase={idBase}>
        <Recents entries={snap.recents} close={close} />
      </TabPanel>
      <TabPanel id="session" value={tab} idBase={idBase}>
        <Session stack={snap.stack} index={snap.index} go={go} />
      </TabPanel>
    </div>
  );
}
