// React bindings for the keymap. One capture-phase keydown listener on the app root: keys are never
// captured when focus is outside the element, and the target comes from `composedPath()` so it works
// across the shadow boundary (see keymap.js).
import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react';

/** @typedef {import('./keymap.js').Keymap} Keymap */
const Ctx = createContext(/** @type {Keymap | null} */ (null));

/**
 * @param {{ keymap: Keymap, root: HTMLElement | ShadowRoot, children?: import('react').ReactNode }} props
 * `root` is the element whose subtree owns the keys (the app root, inside the shadow root when there is one)
 */
export function KeymapProvider({ keymap, root, children }) {
  useEffect(() => {
    const onKey = (/** @type {Event} */ e) => void keymap.handle(/** @type {KeyboardEvent} */ (e));
    root.addEventListener('keydown', onKey, true);
    return () => root.removeEventListener('keydown', onKey, true);
  }, [keymap, root]);
  return <Ctx.Provider value={keymap}>{children}</Ctx.Provider>;
}

/** @returns {Keymap} */
export function useKeymap() {
  const keymap = useContext(Ctx);
  if (!keymap) throw new Error('useKeymap must be used inside <KeymapProvider>');
  return keymap;
}

/**
 * Binds a handler for an action while mounted (and `enabled`). The newest mounted handler wins; return
 * `false` to let the key reach lower scopes. @param {string} id
 * @param {(e: KeyboardEvent) => unknown} fn @param {{ enabled?: boolean }} [opts]
 */
export function useShortcut(id, fn, { enabled = true } = {}) {
  const keymap = useKeymap();
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(
    () => (enabled ? keymap.bind(id, (e) => ref.current(e)) : undefined),
    [keymap, id, enabled],
  );
}

/** Marks a scope active while mounted (a list is focused, a dialog is open). @param {string} scope @param {{ active?: boolean }} [opts] */
export function useKeyScope(scope, { active = true } = {}) {
  const keymap = useKeymap();
  useEffect(() => (active ? keymap.enterScope(scope) : undefined), [keymap, scope, active]);
}

/** @returns {import('./keymap.js').KeymapSnapshot} re-renders when a chord starts, shows its hint or ends */
export function useKeymapSnapshot() {
  const keymap = useKeymap();
  return useSyncExternalStore(keymap.subscribe, keymap.getSnapshot, keymap.getSnapshot);
}
