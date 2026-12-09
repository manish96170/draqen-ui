// i18n runtime (F26-U06): t(key, params) over lazily loaded ICU catalogues, fallback chain, runtime locale
// switching and a store-independent change emitter. No React here (see react.js), no HTML ever produced.
import { createCatalogStore } from './catalog.js';
import { createReporter } from './diagnostics.js';
import { createFormatters } from './format.js';
import { toText } from './icu-format.js';
import {
  directionOf,
  fallbackChainFor,
  isPseudo,
  normalizeLocale,
  resolveLocale,
} from './locale-map.js';
import { getLocale, LOCALES, SOURCE_LOCALE } from './locale-set.js';
import { translate } from './translate.js';

/** @typedef {import('./catalog.js').Loader} Loader */
/** @typedef {import('./icu-format.js').Part} Part */
/** @typedef {import('./diagnostics.js').MissingEvent} MissingEvent */
/** @typedef {import('./diagnostics.js').ErrorEvent} ErrorEvent */
/** @typedef {{ ok: boolean, failed: { lang: string, ns: string, error: unknown }[], superseded?: boolean }} LoadReport */
/** @typedef {{ locale: string, dir: 'ltr'|'rtl', version: number }} Snapshot */
/** @typedef {{ locale?: string, loaders: Loader, fallbackChain?: string[], formatLocale?: string,
 *   timeZone?: string, dev?: boolean, warn?: (msg: string) => void, onMissing?: (e: MissingEvent) => void,
 *   onError?: (e: ErrorEvent) => void }} I18nOptions */

/** @param {string} tag @returns {string} */
const intlLocale = (tag) => (isPseudo(tag) ? tag.split('-')[0] : tag);
/** Known locales, including ones hidden from the picker (`enabled: false`), which stay usable from code. */
const KNOWN = new Set(LOCALES.map((l) => l.code));

/** Constructor and setLocale share this: a tag with no known locale falls back to the source locale. @param {string} tag @returns {string} */
const target = (tag) => resolveLocale(tag, { pseudo: true, supported: KNOWN }) ?? SOURCE_LOCALE;

export class I18n {
  #opts;
  #store;
  #rep;
  #listeners = new Set(/** @type {(() => void)[]} */ ([]));
  #namespaces = new Set(/** @type {string[]} */ ([]));
  #fmt;
  #token = 0;
  #locale = 'en';
  #chain = ['en'];
  /** @type {Snapshot} */ #snap = { locale: 'en', dir: 'ltr', version: 0 };

  /** @param {I18nOptions} options */
  constructor(options) {
    this.#opts = { ...options };
    this.#store = createCatalogStore(options.loaders);
    const dev = options.dev ?? Boolean(/** @type {any} */ (import.meta).env?.DEV);
    this.#rep = createReporter({ ...options, dev, warn: options.warn ?? console.warn });
    this.#locale = target(options.locale ?? 'en');
    this.#chain = fallbackChainFor(this.#locale, options.fallbackChain);
    this.#fmt = this.#makeFormats();
    this.#snap = { locale: this.#locale, dir: directionOf(this.#locale), version: 0 };
  }

  #makeFormats() {
    const ui = intlLocale(this.#locale);
    const fmtLocale = normalizeLocale(this.#opts.formatLocale ?? '') ?? ui;
    return createFormatters(fmtLocale, { timeZone: this.#opts.timeZone, pluralLocale: ui });
  }

  #publish() {
    this.#fmt = this.#makeFormats();
    this.#snap = {
      locale: this.#locale,
      dir: directionOf(this.#locale),
      version: this.#snap.version + 1,
    };
    for (const fn of [...this.#listeners]) {
      try {
        fn();
      } catch (error) {
        this.#rep.error({ type: 'listener', error });
      }
    }
  }

  /** @param {string[]} ns @param {string[]} langs @returns {Promise<LoadReport>} */
  async #loadInto(ns, langs) {
    const res = await Promise.all(
      langs.flatMap((lang) => ns.map((n) => this.#store.ensure(lang, n))),
    );
    const failed = res
      .filter((r) => r.status === 'failed')
      .map(({ lang, ns: n, error }) => ({ lang, ns: n, error }));
    for (const f of failed) this.#rep.error({ type: 'load', ...f });
    return { ok: failed.length === 0, failed };
  }

  /** @param {string} name @param {'one'|'other'} num @returns {string} */
  #term = (name, num) =>
    this.#store.candidates(this.#chain, `common.term.${name}.${num}`)[0]?.msg ??
    name.replace(/_/g, ' ');

  /** @param {string} key @param {Record<string, unknown>} [params] @returns {Part[]} rich parts, never throws */
  parts = (key, params) => {
    const primary = getLocale(this.#chain[0])?.base ? 2 : 1;
    const env = { formats: this.#fmt, locale: intlLocale(this.#locale), term: this.#term };
    const ctx = {
      store: this.#store,
      chain: this.#chain,
      primary,
      locale: this.#locale,
      env,
      rep: this.#rep,
    };
    return translate(ctx, String(key), params);
  };

  /** @param {string} key @param {Record<string, unknown>} [params] @returns {string} plain text */
  t = (key, params) => toText(this.parts(key, params));

  /** Loads namespaces for the current chain and remembers them; retries earlier failures. Never rejects.
   * @param {string[]} ns @returns {Promise<LoadReport>} */
  async load(ns) {
    ns.forEach((n) => this.#namespaces.add(n));
    const chain = this.#chain;
    const report = await this.#loadInto(ns, chain);
    if (chain === this.#chain) this.#publish();
    return report;
  }

  /** Switches language without a reload; the old language stays active until the new one has loaded.
   * @param {string} next @returns {Promise<LoadReport>} */
  async setLocale(next) {
    const mine = ++this.#token;
    const locale = target(next);
    const chain = fallbackChainFor(locale, this.#opts.fallbackChain);
    const report = await this.#loadInto([...this.#namespaces], chain);
    if (mine !== this.#token) return { ...report, ok: false, superseded: true };
    if (report.failed.some((f) => f.lang === chain[0])) return report;
    this.#locale = locale;
    this.#chain = chain;
    this.#publish();
    return report;
  }

  /** @param {{ formatLocale?: string, timeZone?: string }} next */
  setFormat(next) {
    this.#opts = { ...this.#opts, ...next };
    this.#publish();
  }

  /** @param {string} key */
  has = (key) => this.#store.candidates(this.#chain, String(key)).length > 0;

  /** @param {() => void} fn @returns {() => void} unsubscribe */
  subscribe = (fn) => {
    this.#listeners.add(fn);
    return () => void this.#listeners.delete(fn);
  };

  getSnapshot = () => this.#snap;
  get locale() {
    return this.#locale;
  }
  get dir() {
    return this.#snap.dir;
  }
  get chain() {
    return [...this.#chain];
  }
  get fmt() {
    return this.#fmt;
  }
  get listenerCount() {
    return this.#listeners.size;
  }

  dispose() {
    this.#listeners.clear();
    this.#token += 1;
  }
}

/** @param {I18nOptions} options @returns {I18n} */
export const createI18n = (options) => new I18n(options);
