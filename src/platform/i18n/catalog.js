// Catalogue store: lazy per-(language, namespace) loading with in-flight de-duplication, validation and a
// compile cache. A failed load is never cached, so the next load() retries it.
import { IcuError, parse } from './icu-parse.js';
import { PSEUDO_LOCALES } from './locale-set.js';
import { isPseudo } from './locale-map.js';

/** @typedef {import('./icu-parse.js').IcuNode} IcuNode */
/** @typedef {{ msgs: Map<string, string>, ast: Map<string, IcuNode[] | IcuError> }} Catalog */
/** @typedef {(lang: string, ns: string) => Promise<unknown>} Loader resolves a { key: message } object, or null when the file does not exist */
/** @typedef {{ lang: string, ns: string, status: 'ok'|'absent'|'failed', error?: unknown }} LoadResult */

/** @param {unknown} data @returns {Catalog} */
function toCatalog(data) {
  const raw = /** @type {{ default?: unknown }} */ (data)?.default ?? data;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    throw new TypeError('catalogue must be an object');
  const msgs = new Map();
  for (const [k, v] of Object.entries(raw))
    if (k[0] !== '$' && typeof v === 'string') msgs.set(k, v);
  return { msgs, ast: new Map() };
}

/** @param {string} lang @param {string} ns */
const id = (lang, ns) => `${lang}\u0000${ns}`;

/** @param {Loader} loader @param {string} lang @param {string} ns @returns {Promise<unknown>} */
async function fetchCatalog(loader, lang, ns) {
  if (!isPseudo(lang)) return loader(lang, ns);
  const base = PSEUDO_LOCALES[/** @type {keyof typeof PSEUDO_LOCALES} */ (lang)].base;
  const data = await loader(base, ns);
  if (data === null || data === undefined) return null;
  const { pseudoCatalog } = await import('./pseudo.js');
  return pseudoCatalog(Object.fromEntries(toCatalog(data).msgs), lang);
}

export class CatalogStore {
  #loader;
  /** @type {Map<string, Catalog | null>} */ #done = new Map();
  /** @type {Map<string, Promise<LoadResult>>} */ #inflight = new Map();

  /** @param {Loader} loader */
  constructor(loader) {
    this.#loader = loader;
  }

  /** @param {string} lang @param {string} ns @returns {Promise<LoadResult>} */
  async #run(lang, ns) {
    try {
      const data = await fetchCatalog(this.#loader, lang, ns);
      const absent = data === null || data === undefined;
      this.#done.set(id(lang, ns), absent ? null : toCatalog(data));
      return { lang, ns, status: absent ? 'absent' : 'ok' };
    } catch (error) {
      return { lang, ns, status: 'failed', error };
    }
  }

  /** @param {string} lang @param {string} ns @returns {Promise<LoadResult>} */
  ensure(lang, ns) {
    const key = id(lang, ns);
    if (this.#done.has(key))
      return Promise.resolve({ lang, ns, status: this.#done.get(key) ? 'ok' : 'absent' });
    let p = this.#inflight.get(key);
    if (!p) {
      p = this.#run(lang, ns).finally(() => this.#inflight.delete(key));
      this.#inflight.set(key, p);
    }
    return p;
  }

  /** @param {string[]} chain @param {string} key @returns {{ lang: string, cat: Catalog, msg: string }[]} */
  candidates(chain, key) {
    const ns = key.slice(0, Math.max(0, key.indexOf('.')));
    const out = [];
    for (const lang of chain) {
      const cat = this.#done.get(id(lang, ns));
      const msg = cat?.msgs.get(key);
      if (cat && msg !== undefined) out.push({ lang, cat, msg });
    }
    return out;
  }

  /** @param {Catalog} cat @param {string} key @param {string} msg @returns {IcuNode[] | IcuError} */
  compile(cat, key, msg) {
    let ast = cat.ast.get(key);
    if (!ast) {
      try {
        ast = parse(msg);
      } catch (e) {
        ast = e instanceof IcuError ? e : new IcuError('parse', String(e), 0);
      }
      cat.ast.set(key, ast);
    }
    return ast;
  }

  /** @param {string} lang @param {string} ns */
  isLoaded = (lang, ns) => this.#done.has(id(lang, ns));
}

/** @param {Loader} loader */
export const createCatalogStore = (loader) => new CatalogStore(loader);
