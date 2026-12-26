import { VirtualList } from '@/ui-kit';
import { ShortcutRow } from './ShortcutRow.jsx';

/** @param {{ groups: { name: string, rows: { action: import('@/platform/keymap/conflicts.js').KeyAction, label: string, keys: string[] }[] }[],
 * locked: boolean, recording: string, start: (id: string, button: HTMLElement) => void, reset: (id: string) => void }} props */
export function ShortcutGroups({ groups, locked, recording, start, reset }) {
  return groups.map((group) => {
    const row = (/** @type {number} */ i) => (
      <ShortcutRow {...group.rows[i]} {...{ locked, recording, start, reset }} />
    );
    return (
      <section key={group.name} className="dq-shortcut-group">
        <h2 className="dq-prefs__group-title">{group.name}</h2>
        {group.rows.length > 60 ? (
          <VirtualList
            role="list"
            label={group.name}
            count={group.rows.length}
            rowHeight={100}
            rowKey={(i) => group.rows[i].action.id}
            renderRow={row}
            style={{ height: '30rem' }}
          />
        ) : (
          // biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics when list-style is none
          <ul className="dq-shortcut-list" role="list">
            {group.rows.map((entry, i) => (
              <li key={entry.action.id}>{row(i)}</li>
            ))}
          </ul>
        )}
      </section>
    );
  });
}
