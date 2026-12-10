// Shared state of the shell menus: which dialog is open and how a logout starts. One controller per keymap (one
// keymap per app element), so the workspace menu, the user menu, the shortcuts and the command entries stay in step.
// Pure, no React.

/** @typedef {{ switcher: boolean, logout: number | null }} MenuState `logout` is the unsynced-change count the prompt shows, null when closed */
/** @typedef {ReturnType<typeof createController>} MenuController */

/** Mutations that were not sent yet. A stub until the mutation queue exists (F26-U18 replaces it). @returns {Promise<number>} */
const noPendingMutations = async () => 0;

export function createController() {
  /** @type {MenuState} */
  let state = { switcher: false, logout: null };
  const listeners = new Set();
  /** @type {() => unknown} */
  let signOut = () => undefined;
  let pending = noPendingMutations;
  /** @param {Partial<MenuState>} next */
  const set = (next) => {
    state = { ...state, ...next };
    listeners.forEach((fn) => fn());
  };
  return {
    getState: () => state,
    /** @param {() => void} fn */
    subscribe(fn) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    /** @param {{ signOut?: () => unknown, pending?: () => Promise<number> }} o the host event raiser and the pending mutation counter */
    configure(o) {
      signOut = o.signOut ?? signOut;
      pending = o.pending ?? pending;
    },
    openSwitcher: () => set({ switcher: true }),
    closeSwitcher: () => set({ switcher: false }),
    /** Log out never ends the session itself: unsynced changes are asked about first (D-F26-5), then the host is told. */
    async logout() {
      const count = await pending().catch(() => 0);
      if (count > 0) set({ logout: count });
      else signOut();
    },
    cancelLogout: () => set({ logout: null }),
    confirmLogout() {
      set({ logout: null });
      signOut();
    },
  };
}

/** @type {WeakMap<object, MenuController>} */
const controllers = new WeakMap();

/** @param {object} key the keymap of the app element @returns {MenuController} */
export function controllerFor(key) {
  let c = controllers.get(key);
  if (!c) controllers.set(key, (c = createController()));
  return c;
}
