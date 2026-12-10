import { Header, MenuItem } from 'react-aria-components';
import { chordLabels } from '@/platform/keymap/chord.js';
import { useKeymap } from '@/platform/keymap/react.jsx';

/** The keys of an action as the running platform labels them, or null when it has none. @param {string} id */
export function useChordLabel(id) {
  const keymap = useKeymap();
  const chord = keymap.keysOf(id)[0];
  return chord ? chordLabels(chord, keymap.platform).join(' ') : null;
}

/** @param {{ id: string, label: string, shortcut?: string, danger?: boolean, onAction?: () => void }} props */
export function Item({ id, label, shortcut, danger, onAction }) {
  const keys = useChordLabel(shortcut ?? '');
  return (
    <MenuItem
      id={id}
      textValue={label}
      className="dq-menu-item"
      data-danger={danger ? '' : undefined}
      onAction={onAction}
    >
      <span className="dq-menu-label">{label}</span>
      {shortcut && keys ? <kbd className="dq-kbd">{keys}</kbd> : null}
    </MenuItem>
  );
}

/** @param {{ children: import('react').ReactNode }} props */
export const MenuHeading = ({ children }) => <Header className="dq-menu-head">{children}</Header>;
