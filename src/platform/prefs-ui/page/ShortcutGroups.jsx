import { ShortcutRow } from './ShortcutRow.jsx';

/** @param {{ groups: { name: string, rows: { action: import('@/platform/keymap/conflicts.js').KeyAction, label: string, keys: string[] }[] }[],
 * locked: boolean, recording: string, start: (id: string, button: HTMLElement) => void, reset: (id: string) => void }} props */
export function ShortcutGroups({ groups, locked, recording, start, reset }) {
  return groups.map((group) => {
    return (
      <section key={group.name} className="dq-shortcut-group">
        <h2 className="dq-prefs__group-title">{group.name}</h2>
        {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics when list-style is none */}
        <ul className="dq-shortcut-list" role="list">
          {group.rows.map((entry) => (
            <li key={entry.action.id}>
              <ShortcutRow {...entry} {...{ locked, recording, start, reset }} />
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
