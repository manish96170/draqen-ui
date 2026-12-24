import { useEffect, useMemo, useState } from 'react';

/** @typedef {{ id: string, label: string, leading?: import('react').ReactNode, hint?: string, keywords?: string, disabled?: boolean }} PickerOption */

const fold = (/** @type {string} */ s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** 3 prefix, 2 word prefix, 1 substring or keyword, 0 no match. @param {PickerOption} o @param {string} q folded query */
function score(o, q) {
  const label = fold(o.label);
  if (label.startsWith(q)) return 3;
  if (label.split(/[\s\-_/]+/).some((w) => w.startsWith(q))) return 2;
  return label.includes(q) || fold(o.keywords ?? '').includes(q) ? 1 : 0;
}

/** Options matching `query`, best first (stable for equal scores). @param {PickerOption[]} options @param {string} query */
export function filterOptions(options, query) {
  const q = fold(query.trim());
  if (!q) return options;
  return options
    .map((o, i) => ({ o, i, s: score(o, q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.o);
}

/**
 * Local options filtered by `query`, or remote ones from `load(query, { signal })` (debounced, aborted per keystroke).
 * @param {{ options?: PickerOption[], load?: (q: string, ctx: { signal: AbortSignal }) => Promise<PickerOption[]>,
 *   query: string, debounceMs?: number }} p
 * @returns {{ items: PickerOption[], loading: boolean, failed: boolean }}
 */
export function usePickerOptions({ options = [], load, query, debounceMs = 150 }) {
  const [remote, setRemote] = useState(
    /** @type {{ q: string, items: PickerOption[] } | null} */ (null),
  );
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!load) return undefined;
    const ctl = new AbortController();
    const timer = setTimeout(
      () => {
        setFailed(false);
        load(query, { signal: ctl.signal }).then(
          (items) => !ctl.signal.aborted && setRemote({ q: query, items }),
          () => !ctl.signal.aborted && setFailed(true),
        );
      },
      query ? debounceMs : 0,
    );
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [load, query, debounceMs]);
  const local = useMemo(() => filterOptions(options, query), [options, query]);
  if (!load) return { items: local, loading: false, failed: false };
  return {
    items: remote?.q === query && !failed ? remote.items : [],
    loading: !failed && remote?.q !== query,
    failed,
  };
}
