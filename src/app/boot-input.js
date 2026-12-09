// Boot wiring for input: one keymap and one command registry per app element. Neither imports React.
import { createCommandRegistry } from '@/platform/command/registry.js';
import {
  bindCommandShortcuts,
  featureCommandSource,
  navigationSource,
} from '@/platform/command/sources.js';
import { CORE_ACTIONS, actionsFromShortcuts } from '@/platform/keymap/core-shortcuts.js';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { createSessionService } from '@/features/auth/gate/session-service.js';
import {
  createAppRouter,
  createAppStore,
  emit,
  features,
  guardContextOf,
  revalidateOnSession,
} from './boot-services.js';

/** @typedef {import('@/platform/features/defineFeature.js').Feature} Feature */

/**
 * The merged commands, shortcuts, nav items and routes of the registered features. Manifests are validated by
 * `defineFeature` and cross-checked at build time (`check:registry`), so this only merges.
 * @param {readonly Feature[]} list
 */
const mergeFeatures = (list) => {
  /** @param {'commands' | 'shortcuts' | 'navItems' | 'routes'} k */
  const all = (k) =>
    list.flatMap((f) => /** @type {any[]} */ (f[k]).map((x) => ({ ...x, featureId: f.id })));
  return {
    commands: all('commands'),
    shortcuts: all('shortcuts'),
    navItems: all('navItems'),
    routes: all('routes'),
  };
};

/**
 * Commands and shortcuts come from the feature manifests. A clash between shortcuts is reported (not thrown):
 * a broken binding must not stop the app.
 * @param {{ features: readonly Feature[], navigate: (to: string) => unknown,
 *   can: (atom: string) => boolean, onConflict: (message: string) => void }} o
 */
export function createAppInput({ features, navigate, can, onConflict }) {
  const keymap = createKeymap();
  const commands = createCommandRegistry();
  let view = mergeFeatures([]);
  let namespaces = /** @type {string[]} */ ([]);
  /** @type {(() => void)[]} */
  let undo = [];

  const getView = () => view;
  const getContext = () => ({ t: (/** @type {string} */ k) => k, can, entitled: () => true });
  commands.register(featureCommandSource(getView));
  commands.register(navigationSource(getView, navigate));

  /** Replaces the feature set (dev features arrive after the first render). @param {readonly Feature[]} list */
  function setFeatures(list) {
    for (const off of undo.splice(0)) off();
    view = mergeFeatures(list);
    namespaces = [...new Set(list.flatMap((f) => f.i18n))].sort();
    const seen = new Set(CORE_ACTIONS.map((a) => a.id));
    const own = view.shortcuts.filter((s) => {
      if (seen.has(s.id)) onConflict(`duplicate shortcut id "${s.id}"`);
      return !seen.has(s.id) && Boolean(seen.add(s.id));
    });
    undo = [
      keymap.define([...CORE_ACTIONS, ...actionsFromShortcuts(own)]),
      bindCommandShortcuts(keymap, getView, getContext),
    ];
    for (const c of keymap.allConflicts()) {
      onConflict(`shortcut conflict (${c.kind}) between "${c.a}" and "${c.b}": ${c.sequence}`);
    }
  }
  setFeatures(features);

  return {
    keymap,
    commands,
    /** @returns {string[]} i18n namespaces of the registered features: command and nav labels live there */
    namespaces: () => namespaces,
    /** @param {string} id @returns {{ labelKey: string, atom?: string } | undefined} the command that shares a shortcut's id: its label and permission */
    describe: (id) => view.commands.find((c) => c.id === id),
    setFeatures,
    dispose() {
      for (const off of undo.splice(0)) off();
      keymap.dispose();
    },
  };
}

/**
 * Router, store, keymap and command registry of one app element, torn down through `add`.
 * @param {HTMLElement} rootEl @param {Parameters<typeof createAppRouter>[1]} props @param {(fn: () => void) => void} add
 * @param {() => import('@/platform/host/host-token.js').TokenProvider | null | undefined} [getTokenProvider]
 */
export function createAppServices(rootEl, props, add, getTokenProvider) {
  /** @type {ReturnType<typeof createAppInput> | null} */
  let input = null;
  const auth = createSessionService({ getHostProvider: getTokenProvider });
  let guard = guardContextOf({ getState: () => ({ session: { status: 'booting' } }) });
  const router = createAppRouter(
    rootEl,
    props,
    (all) => input?.setFeatures(all),
    () => guard(),
  );
  add(router.dispose);
  const store = createAppStore(rootEl, auth);
  add(() => store.dispose());
  guard = guardContextOf(store);
  add(revalidateOnSession(store, router));
  void auth.start();
  input = createAppInput({
    features,
    navigate: (to) => router.navigate(to),
    can: (atom) => store.getState().session.permissions.includes(atom),
    onConflict: (message) =>
      emit(rootEl, 'draqen:error', { code: 'keymap_conflict', fatal: false, message }),
  });
  add(() => input?.dispose());
  return {
    router,
    auth,
    store,
    keymap: input.keymap,
    commands: input.commands,
    namespaces: input.namespaces,
    describe: input.describe,
  };
}
