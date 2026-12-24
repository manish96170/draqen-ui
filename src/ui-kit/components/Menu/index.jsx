import { useRef, useState } from 'react';
import { MenuTrigger, Popover as AriaPopover } from 'react-aria-components';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import popoverCss from '../Popover/Popover.css?dq';
import css from './Menu.css?dq';
import { MenuList } from './MenuItems.jsx';

/**
 * Button-triggered menu on React Aria: arrows, Home/End, typeahead (matches `label`), Enter/Space, Esc closes one
 * level, Tab closes, ArrowRight/ArrowLeft (mirrored in RTL) open and close submenus. Entries are `{ id, label,
 * icon?, shortcut?, danger?, disabled?, checked?, onSelect?, items? }` (`items` makes a submenu, `checked` a
 * checkbox item) or `{ separator: true }`; labels are translated by the caller. `trigger` is one React Aria
 * pressable (Button, IconButton). Items are at least `--dq-hit-min` tall.
 * @typedef {import('./MenuItems.jsx').MenuEntry} MenuEntry
 * @typedef {{ trigger: import('react').ReactNode, items: MenuEntry[], label: string, placement?: string,
 *   open?: boolean, onOpenChange?: (open: boolean) => void }} MenuProps
 * @param {MenuProps} props
 */
export function Menu({ trigger, items, label, placement = 'bottom start', open, onOpenChange }) {
  useKitStyles('popover', popoverCss);
  useKitStyles('menu', css);
  return (
    <MenuTrigger isOpen={open} onOpenChange={onOpenChange}>
      {trigger}
      <AriaPopover className="dq-popover" placement={/** @type {any} */ (placement)} offset={4}>
        <MenuList entries={items} label={label} />
      </AriaPopover>
    </MenuTrigger>
  );
}

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** @param {import('react').SyntheticEvent} e @returns {{ x: number, y: number }} */
function anchorOf(e) {
  const m = /** @type {MouseEvent} */ (e.nativeEvent);
  if (m.clientX || m.clientY) return { x: m.clientX, y: m.clientY };
  const r = /** @type {Element} */ (e.target).getBoundingClientRect();
  return { x: r.left + 8, y: r.bottom };
}

/**
 * Context menu around `children`: right-click, the Menu key and Shift+F10 open it at that point (long press on
 * touch is left to the platform's contextmenu event). Same entries as Menu. Focus returns to the target.
 * @param {{ items: MenuEntry[], label: string, children?: import('react').ReactNode }} props
 */
export function ContextMenu({ items, label, children }) {
  useKitStyles('popover', popoverCss);
  useKitStyles('menu', css);
  const [at, setAt] = useState(/** @type {{ x: number, y: number } | null} */ (null));
  const ref = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const open = (/** @type {import('react').SyntheticEvent} */ e) => {
    e.preventDefault();
    /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest(FOCUSABLE))?.focus(
      { preventScroll: true },
    );
    setAt(anchorOf(e));
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: display:contents wrapper only catches bubbled contextmenu/key events from its focusable children
    <div
      style={{ display: 'contents' }}
      onContextMenu={open}
      onKeyDown={(e) => {
        if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) open(e);
      }}
    >
      {children}
      {at && (
        <span
          ref={ref}
          aria-hidden="true"
          style={{ position: 'fixed', left: at.x, top: at.y, width: 0, height: 0 }}
        />
      )}
      <AriaPopover
        className="dq-popover"
        isOpen={at !== null}
        onOpenChange={(o) => !o && setAt(null)}
        triggerRef={ref}
        placement="bottom start"
        offset={0}
      >
        <MenuList entries={items} label={label} autoFocus="first" />
      </AriaPopover>
    </div>
  );
}
