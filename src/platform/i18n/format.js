// Intl-based formatters bound to one formatting locale and an injected time zone (i18n-keys.md section 13).
// No hand-rolled patterns. Instances are cached per formatter set (bounded), so repeated calls stay cheap.

const MAX_CACHE = 60;
const UNITS = /** @type {const} */ ([
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
]);

/** @typedef {import('./icu-format.js').MessageFormats} MessageFormats */

/** @param {string | undefined} timeZone @returns {string | undefined} the zone if the engine knows it */
function validZone(timeZone) {
  if (!timeZone) return undefined;
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return timeZone;
  } catch {
    return undefined;
  }
}

/** Formatters for one formatting locale; plural rules follow the UI language, not the formatting locale. */
export class Formatters {
  /** @type {Map<string, object>} */ #cache = new Map();

  /** @param {string} locale an Intl-valid BCP 47 tag
   * @param {{ timeZone?: string, pluralLocale?: string }} [opts] IANA zone for absolute timestamps */
  constructor(locale, opts = {}) {
    this.locale = locale;
    this.timeZone = validZone(opts.timeZone);
    this.pluralLocale = opts.pluralLocale ?? locale;
  }

  /** @template T @param {string} key @param {() => T} make @returns {T} */
  #memo(key, make) {
    let hit = /** @type {T | undefined} */ (this.#cache.get(key));
    if (hit === undefined) {
      if (this.#cache.size >= MAX_CACHE) this.#cache.clear();
      hit = make();
      this.#cache.set(key, /** @type {object} */ (hit));
    }
    return hit;
  }
  /** @param {Intl.NumberFormatOptions} [o] */
  #nf(o) {
    return this.#memo(`n${JSON.stringify(o ?? {})}`, () => new Intl.NumberFormat(this.locale, o));
  }
  /** @param {Intl.DateTimeFormatOptions} o */
  #df(o) {
    const full = { ...o, timeZone: o.timeZone ?? this.timeZone };
    return this.#memo(`d${JSON.stringify(full)}`, () => new Intl.DateTimeFormat(this.locale, full));
  }

  /** @param {number | bigint} n @param {Intl.NumberFormatOptions} [o] */
  number = (n, o) => this.#nf(o).format(n);
  /** @param {number} n @param {string} currency ISO 4217 code supplied by the data, never inferred */
  currency = (n, currency) => this.#nf({ style: 'currency', currency }).format(n);
  /** @param {number} n ratio, 0.25 -> 25% */
  percent = (n) => this.#nf({ style: 'percent' }).format(n);
  /** @param {Date | number} d @param {Intl.DateTimeFormatOptions} [o] */
  date = (d, o = { dateStyle: 'medium' }) => this.#df(o).format(d);
  /** @param {Date | number} d @param {Intl.DateTimeFormatOptions} [o] */
  time = (d, o = { timeStyle: 'short' }) => this.#df(o).format(d);
  /** @param {Date | number} d */
  dateTime = (d) => this.#df({ dateStyle: 'medium', timeStyle: 'short' }).format(d);

  /** Floating date (due dates): the same calendar day for everyone, never zone-converted.
   * @param {string} iso YYYY-MM-DD @param {Intl.DateTimeFormatOptions} [o] */
  dateOnly = (iso, o = { dateStyle: 'medium' }) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) throw new RangeError('dateOnly expects YYYY-MM-DD');
    return this.#df({ ...o, timeZone: 'UTC' }).format(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  };
  /** @param {number} value negative = past @param {Intl.RelativeTimeFormatUnit} unit */
  relative = (value, unit) =>
    this.#memo('r', () => new Intl.RelativeTimeFormat(this.locale, { numeric: 'auto' })).format(
      value,
      unit,
    );
  /** "5 minutes ago" with the largest fitting unit. @param {Date | number} when @param {Date | number} [now] */
  relativeTo = (when, now = Date.now()) => {
    const secs = (Number(when) - Number(now)) / 1000;
    const [unit, size] = UNITS.find(([, s]) => Math.abs(secs) >= s) ?? UNITS[UNITS.length - 1];
    return this.relative(Math.round(secs / size), unit);
  };
  /** @param {Iterable<string>} items @param {Intl.ListFormatOptions} [o] */
  list = (items, o = { type: 'conjunction' }) =>
    this.#memo(`l${JSON.stringify(o)}`, () => new Intl.ListFormat(this.locale, o)).format(items);
  /** @param {string[]} items sorted with the locale's collation */
  sort = (items) => [...items].sort(this.#memo('c', () => new Intl.Collator(this.locale)).compare);
  /** @param {number} n @param {boolean} ordinal */
  category = (n, ordinal) =>
    this.#memo(
      `p${ordinal}`,
      () => new Intl.PluralRules(this.pluralLocale, { type: ordinal ? 'ordinal' : 'cardinal' }),
    ).select(n);
}

/** @param {string} locale @param {{ timeZone?: string, pluralLocale?: string }} [opts] @returns {Formatters} */
export const createFormatters = (locale, opts) => new Formatters(locale, opts);
