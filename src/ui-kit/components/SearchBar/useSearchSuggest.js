import { useState } from 'react';
import { isImeEnter } from '../../ime/use-ime-safe-enter.js';

/** @typedef {{ id: string, label: string, hint?: string }} SearchField */

/**
 * The `@field` suggestion state: the options for the word being typed, the highlighted one, and the keys that
 * drive them. Typing `@` opens the list; Esc closes it until the text changes.
 * @param {{ value: string, fields: SearchField[], onChange: (v: string) => void, onAddChip: (f: SearchField) => void }} p
 */
export function useSearchSuggest({ value, fields, onChange, onAddChip }) {
  const [hi, setHi] = useState(0);
  const [closedFor, setClosedFor] = useState(/** @type {string | null} */ (null));
  const m = /(^|\s)@(\S*)$/.exec(value);
  const needle = (m?.[2] ?? '').toLowerCase();
  const all = m ? fields.filter((f) => f.label.toLowerCase().includes(needle)).slice(0, 8) : [];
  const options = closedFor === value ? [] : all;
  const active = options.length ? hi % options.length : -1;
  /** @param {SearchField} f */
  const pick = (f) => {
    onChange(value.slice(0, /** @type {RegExpExecArray} */ (m).index + (m?.[1]?.length ?? 0)));
    onAddChip(f);
    setHi(0);
  };
  /** Arrow keys and Esc while the list is open; true when the key was used. @param {import('react').KeyboardEvent} e */
  const navigate = (e) => {
    if (!options.length) return false;
    const step = { ArrowDown: 1, ArrowUp: options.length - 1 }[/** @type {'ArrowUp'} */ (e.key)];
    if (step !== undefined) setHi(active + step);
    else if (e.key === 'Escape') setClosedFor(value);
    else return false;
    e.preventDefault();
    e.stopPropagation();
    return true;
  };
  /**
   * All keys that are not Enter: list navigation, Tab to pick, Backspace to remove the last chip.
   * @param {import('react').KeyboardEvent} e
   * @param {{ value: string, chips: { id: string }[], onRemoveChip?: (id: string) => void }} ctx
   */
  const onKey = (e, { chips, onRemoveChip }) => {
    if (isImeEnter(e, -Number.POSITIVE_INFINITY)) return;
    if (navigate(e)) return;
    if (e.key === 'Tab' && !e.shiftKey && active >= 0) {
      e.preventDefault();
      pick(options[active]);
    } else if (e.key === 'Backspace' && !value && chips.length) {
      onRemoveChip?.(/** @type {{ id: string }} */ (chips.at(-1)).id);
    }
  };
  return { options, active, pick, onKey, reset: () => setHi(0) };
}
