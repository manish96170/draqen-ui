// Command source registry (F26 9.9). Sources produce commands for a query; the registry filters them by
// permission, ranks them by fuzzy score and honours prefix modes (`i foo` asks only the source with prefix `i`).
// Pure, no React. This file is the registry only (it is in the first-load bundle); querying lives in query.js,
// which the lazy command menu loads.

/**
 * @typedef {{ id: string, title: string, subtitle?: string, keywords?: string[], section?: string,
 *   shortcut?: string, atom?: string, entitlement?: string, kind?: 'action' | 'nav' | 'entity' | 'pref',
 *   when?: (ctx: CommandContext) => boolean,
 *   perform: (ctx: CommandContext, helpers: { close: () => void }) => void | Promise<void> }} Command
 * @typedef {{ t: (key: string, params?: Record<string, unknown>) => string,
 *   can: (atom: string) => boolean, entitled: (entitlement: string) => boolean,
 *   route?: string, signal?: AbortSignal, [extra: string]: unknown }} CommandContext
 * @typedef {{ id: string, priority?: number, prefix?: string,
 *   items: (query: string, ctx: CommandContext) => Command[] | Promise<Command[]> }} CommandSource
 * @typedef {Command & { score: number, sourceId: string }} Ranked
 * @typedef {import('../command-context/context.js').CommandContextSpec} ContextSpec
 */

/** @param {Map<string, CommandSource>} sources @param {CommandSource} source */
function checkSource(sources, source) {
  if (!source?.id || typeof source.items !== 'function') throw new Error('invalid command source');
  if (sources.has(source.id)) throw new Error(`duplicate command source "${source.id}"`);
  if (source.prefix !== undefined && !/^\S$/.test(source.prefix)) {
    throw new Error(`command source "${source.id}": prefix must be one character`);
  }
  const clash = [...sources.values()].find((s) => source.prefix && s.prefix === source.prefix);
  if (clash) throw new Error(`command prefix "${source.prefix}" is used by "${clash.id}"`);
}

export function createCommandRegistry() {
  /** @type {Map<string, CommandSource>} */
  const sources = new Map();
  /** @type {Map<number, ContextSpec>} */
  const contexts = new Map();
  /** @type {Set<() => void>} */
  const listeners = new Set();
  let seq = 0;
  const changed = () => listeners.forEach((fn) => fn());
  return {
    /** @param {CommandSource} source @returns {() => void} */
    register(source) {
      checkSource(sources, source);
      sources.set(source.id, source);
      return () => void sources.delete(source.id);
    },
    sources: () => [...sources.values()],
    /** Context API (F26-U57). The newest registration of the highest priority is the active context.
     * @param {ContextSpec} spec @returns {() => void} */
    registerContext(spec) {
      if (!spec?.scope) throw new Error('invalid command context');
      const key = ++seq;
      contexts.set(key, { ...spec, seq: key });
      changed();
      return () => void (contexts.delete(key) && changed());
    },
    contexts: () => [...contexts.values()],
    /** @param {() => void} fn @returns {() => void} */
    onContextChange: (fn) => (listeners.add(fn), () => void listeners.delete(fn)),
  };
}

/** @typedef {ReturnType<typeof createCommandRegistry>} CommandRegistry */
