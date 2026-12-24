import {
  Menu as AriaMenu,
  MenuItem,
  Popover as AriaPopover,
  Separator,
  MenuSection,
  SubmenuTrigger,
} from 'react-aria-components';
import { withDomAttrs } from '../../primitives/dom-attrs.js';
import { shortcutAria } from '../../primitives/shortcut.js';
import { Icon } from '../Icon/index.jsx';
import { Kbd } from '../Kbd/index.jsx';

/**
 * @typedef {{ id?: string, label?: string, separator?: boolean, icon?: string, shortcut?: string, danger?: boolean,
 *   disabled?: boolean, checked?: boolean, onSelect?: (checked?: boolean) => void, items?: MenuEntry[] }} MenuEntry
 */

/** @param {{ item: MenuEntry, sub?: boolean }} props */
function Row({ item, sub }) {
  const checkable = item.checked !== undefined;
  return (
    <MenuItem
      id={item.id}
      textValue={item.label ?? ''}
      isDisabled={item.disabled}
      onAction={item.checked === undefined ? item.onSelect : undefined}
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

/** Runs of checkable entries become one multi-select section so only they are checkbox items.
 * @param {MenuEntry[]} entries @returns {(MenuEntry | MenuEntry[])[]} */
function group(entries) {
  /** @type {(MenuEntry | MenuEntry[])[]} */
  const out = [];
  for (const e of entries) {
    const last = out.at(-1);
    if (e.checked === undefined) out.push(e);
    else if (Array.isArray(last)) last.push(e);
    else out.push([e]);
  }
  return out;
}

/** @param {{ run: MenuEntry[], label: string }} props */
function CheckRun({ run, label }) {
  const selected = run.filter((e) => e.checked).map((e) => String(e.id));
  return (
    <MenuSection
      aria-label={label}
      selectionMode="multiple"
      selectedKeys={selected}
      onSelectionChange={(keys) => {
        const next = new Set(keys === 'all' ? run.map((e) => String(e.id)) : [...keys].map(String));
        for (const e of run) {
          const on = next.has(String(e.id));
          if (on !== !!e.checked) e.onSelect?.(on);
        }
      }}
    >
      {run.map((e) => (
        <Row key={e.id} item={e} />
      ))}
    </MenuSection>
  );
}

/** @param {{ entries: MenuEntry[], label: string, onClose?: () => void, autoFocus?: boolean | 'first' }} props */
export function MenuList({ entries, label, onClose, autoFocus }) {
  return (
    <AriaMenu aria-label={label} className="dq-menu" onClose={onClose} autoFocus={autoFocus}>
      {group(entries).map((e, i) => {
        if (Array.isArray(e)) return <CheckRun key={e[0].id} run={e} label={label} />;
        if (e.separator) return <Separator key={e.id ?? `sep-${i}`} className="dq-menu__sep" />;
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
