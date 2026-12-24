import { useMemo, useState } from 'react';
import { usePickerOptions } from './usePickerOptions.js';

const firstEnabled = (/** @type {{ disabled?: boolean }[]} */ list) =>
  list.findIndex((o) => !o.disabled);

/**
 * State of the open picker: query, options, the highlighted option (by id, so it survives a list change) and picking.
 * @param {{ options?: any[], load?: any, value: any, multi?: boolean, limit: number,
 *   onChange: (v: any) => void, close: () => void }} p
 */
export function usePickerState({ options, load, value, multi, limit, onChange, close }) {
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(/** @type {string | null} */ (null));
  const { items, loading, failed } = usePickerOptions({ options, load, query });
  const shown = items.length > limit ? items.slice(0, limit) : items;
  const selected = useMemo(
    () => new Set(multi ? (value ?? []) : value == null ? [] : [value]),
    [value, multi],
  );
  const at = shown.findIndex((o) => o.id === activeId);
  const chosen = shown.findIndex((o) => selected.has(o.id) && !o.disabled);
  const active = at >= 0 ? at : !query && chosen >= 0 ? chosen : firstEnabled(shown);
  const moveTo = (/** @type {number} */ i) => {
    const to = Math.max(0, Math.min(shown.length - 1, i));
    if (shown[to]) setActiveId(shown[to].id);
  };
  const pick = (/** @type {any} */ o) => {
    if (!o || o.disabled) return;
    if (!multi) {
      onChange(o.id);
      close();
    } else
      onChange(selected.has(o.id) ? [...selected].filter((x) => x !== o.id) : [...selected, o.id]);
  };
  return {
    query,
    setQuery,
    shown,
    more: items.length - shown.length,
    active,
    selected,
    loading,
    failed,
    setActiveId,
    moveTo,
    pick,
  };
}
