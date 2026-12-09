// Built-in command sources (F26 9.9): feature commands and navigation. Entity sources (issues, projects, ...)
// are registered by their features through the same registry.

/** @typedef {import('./registry.js').Command} Command */
/** @typedef {import('./registry.js').CommandSource} CommandSource */
/** @typedef {{ commands: readonly { id: string, labelKey: string, run: () => unknown, atom?: string }[],
 *   shortcuts: readonly { id: string }[], navItems: readonly { id: string, labelKey: string, route: string, atom?: string }[],
 *   routes: readonly { id: string, path: string }[] }} FeatureView */

/** Label keys come from feature manifests (`labelKey`), which `defineFeature` validates as literal keys.
 * @param {import('./registry.js').CommandContext} ctx @param {string} key */
const translate = ({ t: text }, key) => text(key);

/** Commands declared in `defineFeature({ commands })`; a shortcut with the same id shows its keys.
 * @param {() => FeatureView} getView read on every query, so features that arrive later are included
 * @returns {CommandSource} */
export function featureCommandSource(getView) {
  return {
    id: 'features',
    priority: 100,
    items(_query, ctx) {
      const view = getView();
      const keyed = new Set(view.shortcuts.map((s) => s.id));
      return view.commands.map((c) => ({
        id: c.id,
        title: translate(ctx, c.labelKey),
        section: 'actions',
        kind: 'action',
        atom: c.atom,
        shortcut: keyed.has(c.id) ? c.id : undefined,
        perform: (_ctx, { close }) => {
          close();
          return /** @type {void} */ (c.run());
        },
      }));
    },
  };
}

/** Routes whose path has no parameters are reachable by name.
 * @param {() => FeatureView} getView @param {(to: string) => unknown} navigate @returns {CommandSource} */
export function navigationSource(getView, navigate) {
  return {
    id: 'navigation',
    priority: 200,
    items(_query, ctx) {
      const view = getView();
      /** @type {Command[]} */
      const out = [];
      for (const n of view.navItems) {
        const path = view.routes.find((r) => r.id === n.route)?.path;
        if (!path || /[:*]/.test(path)) continue;
        out.push({
          id: `nav.${n.id}`,
          title: translate(ctx, n.labelKey),
          section: 'navigate',
          kind: 'nav',
          atom: n.atom,
          perform: (_ctx, { close }) => {
            close();
            return /** @type {void} */ (void navigate(path));
          },
        });
      }
      return out;
    },
  };
}

/** Runs the command whose id equals a shortcut id when that shortcut fires.
 * @param {{ bind: (id: string, fn: () => unknown) => () => void }} keymap
 * @param {() => FeatureView} getView @param {() => import('./registry.js').CommandContext} getContext
 * @returns {() => void} unbind everything */
export function bindCommandShortcuts(keymap, getView, getContext) {
  const view = getView();
  const ids = new Set(view.commands.map((c) => c.id));
  const offs = view.shortcuts
    .filter((s) => ids.has(s.id))
    .map((s) =>
      keymap.bind(s.id, () => {
        const c = getView().commands.find((x) => x.id === s.id);
        const ctx = getContext();
        if (!c || (c.atom && !ctx.can(c.atom))) return false;
        void c.run();
        return true;
      }),
    );
  return () => offs.forEach((off) => off());
}
