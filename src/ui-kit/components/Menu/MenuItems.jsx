import {
  Menu as AriaMenu,
  MenuItem,
  Popover as AriaPopover,
  Separator,
  SubmenuTrigger,
} from 'react-aria-components';
import { withDomAttrs } from '../../primitives/dom-attrs.js';
import { shortcutAria } from '../../primitives/shortcut.js';
import { Icon } from '../Icon/index.jsx';
import { Kbd } from '../Kbd/index.jsx';

/**
 * @typedef {{ id?: string, label?: string, separator?: boolean, icon?: string, shortcut?: string, danger?: boolean,
 *   disabled?: boolean, checked?: boolean, onSelect?: () => void, items?: MenuEntry[] }} MenuEntry
 */

/** @param {{ item: MenuEntry, sub?: boolean }} props */
function Row({ item, sub }) {
  const checkable = item.checked !== undefined;
  return (
    <MenuItem
      id={item.id}
      textValue={item.label ?? ''}
      isDisabled={item.disabled}
      onAction={item.onSelect}
      className="dq-menu__item"
      data-danger={item.danger ? '' : undefined}
      ref={withDomAttrs({ 'aria-keyshortcuts': shortcutAria(item.shortcut) })}
    >
      {checkable && <Icon name="check" size={14} className="dq-menu__check" />}
      {item.icon && <Icon name={item.icon} />}
      <span className="dq-menu__label">{item.label}</span>
      {item.shortcut && <Kbd keys={item.shortcut} decorative />}
      {sub && <Icon name="chevronRight" size={14} className="dq-menu__chev" />}
    </MenuItem>
  );
}

/** @param {{ entries: MenuEntry[], label: string, onClose?: () => void, autoFocus?: boolean | 'first' }} props */
export function MenuList({ entries, label, onClose, autoFocus }) {
  const checks = entries.filter((e) => e.checked !== undefined);
  const selected = checks.filter((e) => e.checked).map((e) => String(e.id));
  return (
    <AriaMenu
      aria-label={label}
      className="dq-menu"
      onClose={onClose}
      autoFocus={autoFocus}
      selectionMode={checks.length ? 'multiple' : 'none'}
      selectedKeys={checks.length ? selected : undefined}
    >
      {entries.map((e, i) => {
        if ('separator' in e)
          return <Separator key={e.id ?? `sep-${i}`} className="dq-menu__sep" />;
        if (!e.items) return <Row key={e.id} item={e} />;
        return (
          <SubmenuTrigger key={e.id}>
            <Row item={e} sub />
            <AriaPopover className="dq-popover dq-menu__pop" offset={0} crossOffset={-4}>
              <MenuList entries={e.items} label={e.label ?? ''} onClose={onClose} />
            </AriaPopover>
          </SubmenuTrigger>
        );
      })}
    </AriaMenu>
  );
}
