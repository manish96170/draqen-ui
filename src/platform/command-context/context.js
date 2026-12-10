// Command menu context API (F26-U57). A feature registers what the user is looking at (the open issue, the
// selected rows) with `registry.registerContext(...)`; while the command menu is open the active context adds
// its own commands, ahead of everything else, and a pill that names its targets. One mechanism serves the
// focused issue and the selection. Loaded with the command menu (query.js), not with the first-load bundle.

/**
 * @typedef {{ labelKey: string, params?: Record<string, unknown> }} ContextPill
 * @typedef {{ scope: string, targets?: readonly unknown[], priority?: number, pill?: ContextPill,
 *   commands?: (targets: readonly unknown[], ctx: import('../command/registry.js').CommandContext) => import('../command/registry.js').Command[],
 *   seq?: number }} CommandContextSpec
 * `commands` returns the contextual commands; each runs with `ctx.context = { scope, targets }`.
 * `pill` is an i18n key and its parameters; without it the pill reads "n items" from the number of targets.
 */

/** Priority of the context source: contextual commands rank above every other source.
 * Fixed here so that a feature cannot place its context between built-in sources. */
export const CONTEXT_PRIORITY = 1e7;

/** The context the menu shows: highest `priority`, then the newest registration.
 * @param {import('../command/registry.js').CommandRegistry} registry @returns {CommandContextSpec | null} */
export function activeContext(registry) {
  let best = /** @type {CommandContextSpec | null} */ (null);
  for (const c of registry.contexts()) {
    const rank = c.priority ?? 0;
    if (
      !best ||
      rank > (best.priority ?? 0) ||
      (rank === (best.priority ?? 0) && (c.seq ?? 0) > (best.seq ?? 0))
    )
      best = c;
  }
  return best;
}

/** Pill label key and parameters of a context. @param {CommandContextSpec} c @returns {ContextPill} */
export function pillOf(c) {
  return (
    c.pill ?? { labelKey: 'shell.command.context.items', params: { count: c.targets?.length ?? 0 } }
  );
}

/** The command source of a context: its commands, handed the targets they act on.
 * @param {CommandContextSpec} c @returns {import('../command/registry.js').CommandSource} */
export function contextSource(c) {
  const targets = c.targets ?? [];
  return {
    id: `context:${c.scope}`,
    priority: CONTEXT_PRIORITY,
    items(_query, ctx) {
      const scoped = { ...ctx, context: { scope: c.scope, targets } };
      return (c.commands?.(targets, scoped) ?? []).map(({ when, ...cmd }) => ({
        ...cmd,
        section: cmd.section ?? 'actions',
        ...(when && {
          when: (/** @type {typeof ctx} */ x) => when({ ...x, context: scoped.context }),
        }),
        perform: (x, h) => cmd.perform({ ...x, context: scoped.context }, h),
      }));
    },
  };
}
