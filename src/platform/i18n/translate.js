// Resolves one key to renderable parts along the fallback chain. Never throws.
import { evaluate } from './icu-format.js';
import { IcuError } from './icu-parse.js';

/** @typedef {import('./icu-format.js').Part} Part */
/** @typedef {import('./icu-format.js').Env} Env */
/** @typedef {ReturnType<typeof import('./catalog.js').createCatalogStore>} Store */
/** @typedef {ReturnType<typeof import('./diagnostics.js').createReporter>} Reporter */

/**
 * @param {{ store: Store, chain: string[], primary: number, locale: string, env: Env, rep: Reporter }} ctx
 * @param {string} key @param {Record<string, unknown> | undefined} params
 * @returns {Part[]}
 */
export function translate(ctx, key, params) {
  const { store, chain, locale, env, rep } = ctx;
  const found = store.candidates(chain, key);
  for (const { lang, cat, msg } of found) {
    try {
      /** @type {Part[]} */
      let out = [msg];
      if (/[{}<'#]/.test(msg)) {
        const ast = store.compile(cat, key, msg);
        if (ast instanceof IcuError) throw ast;
        out = evaluate(ast, params ?? {}, env);
      }
      if (chain.indexOf(lang) >= ctx.primary) rep.missing({ type: 'fallback', key, locale });
      return out;
    } catch (error) {
      rep.error({ type: error instanceof IcuError ? 'parse' : 'format', key, error });
    }
  }
  if (found.length === 0) rep.missing({ type: 'missing', key, locale });
  return [key];
}
