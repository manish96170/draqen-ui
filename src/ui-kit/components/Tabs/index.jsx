import { useRef } from 'react';
import { useFormat } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Tabs.css?dq';

const tabId = (/** @type {string} */ base, /** @type {string} */ id) => `${base}-tab-${id}`;
const panelId = (/** @type {string} */ base, /** @type {string} */ id) => `${base}-panel-${id}`;

/** Index the key moves to, or -1. Left/Right swap in RTL. @param {string} key @param {number} i @param {number} n @param {boolean} rtl */
function target(key, i, n, rtl) {
  const next = rtl ? 'ArrowLeft' : 'ArrowRight';
  const prev = rtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === next) return (i + 1) % n;
  if (key === prev) return (i - 1 + n) % n;
  if (key === 'Home') return 0;
  return key === 'End' ? n - 1 : -1;
}

/**
 * Tab list with a roving tabindex (one tab stop). Arrows (mirrored in RTL), Home and End move focus to the next
 * enabled tab; `activation="auto"` (default) selects as focus moves, `"manual"` waits for Enter or Space. Pair with
 * `TabPanel` using the same `idBase` (tabs get `aria-controls`). `items` are `{ id, label, count?, disabled? }`
 * with translated labels; the count is part of the accessible name ("Triage 4"). `label` names the list.
 * @typedef {{ items: { id: string, label: string, count?: number, disabled?: boolean }[], value: string,
 *   onChange: (id: string) => void, label: string, idBase?: string, activation?: 'auto' | 'manual',
 *   className?: string }} TabsProps
 * @param {TabsProps} props
 */
export function Tabs({
  items,
  value,
  onChange,
  label,
  idBase = 'dq-tabs',
  activation = 'auto',
  className,
}) {
  useKitStyles('tabs', css);
  const fmt = useFormat();
  const refs = useRef(/** @type {Map<string, HTMLElement>} */ (new Map()));
  const enabled = items.filter((t) => !t.disabled);
  const onKeyDown = (/** @type {import('react').KeyboardEvent<HTMLElement>} */ e) => {
    if (e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const from = enabled.findIndex((t) => tabId(idBase, t.id) === e.currentTarget.id);
    const to = target(e.key, Math.max(from, 0), enabled.length, rtl);
    if (to < 0) return;
    e.preventDefault();
    const next = enabled[to];
    if (activation === 'auto') onChange(next.id);
    refs.current.get(next.id)?.focus();
  };
  const active = items.some((t) => t.id === value && !t.disabled) ? value : enabled[0]?.id;
  return (
    <div role="tablist" aria-label={label} className={cx('dq-tabs', className)}>
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={tabId(idBase, t.id)}
          ref={(el) => {
            if (el) refs.current.set(t.id, el);
            else refs.current.delete(t.id);
          }}
          aria-selected={t.id === value}
          aria-controls={t.id === value ? panelId(idBase, t.id) : undefined}
          disabled={t.disabled}
          tabIndex={t.id === active ? 0 : -1}
          className="dq-tab"
          onClick={() => onChange(t.id)}
          onKeyDown={onKeyDown}
        >
          {t.label}
          {t.count != null && <span className="dq-tab__count">{fmt.number(t.count)}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * Panel of one tab; renders only while it is the selected one. Focusable (`tabIndex=0`) so a panel without a
 * focusable child is still reachable with Tab.
 * @param {{ id: string, value: string, idBase?: string, children?: import('react').ReactNode, className?: string }} props
 */
export function TabPanel({ id, value, idBase = 'dq-tabs', children, className }) {
  if (id !== value) return null;
  return (
    <div
      role="tabpanel"
      id={panelId(idBase, id)}
      aria-labelledby={tabId(idBase, id)}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: WAI-ARIA tabs: the panel is a tab stop when it has no focusable first child
      tabIndex={0}
      className={cx('dq-tabpanel', className)}
    >
      {children}
    </div>
  );
}
