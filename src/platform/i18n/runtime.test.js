import { describe, expect, it, vi } from 'vitest';
import { createI18n } from './runtime.js';

const EN = {
  'common.a.b.c': 'English A',
  'common.only.en.label': 'Only English',
  'common.count.files.label': '{count, plural, one {# file} other {# files}}',
  'common.term.issue.one': 'Issue',
  'common.term.issue.other': 'Issues',
  'common.create.term.label': 'Create {term.issue.one|lower}',
  'list.row.title.label': 'Row',
};
const FR = {
  'common.a.b.c': 'Français A',
  'common.count.files.label':
    '{count, plural, one {# fichier} many {# de fichiers} other {# fichiers}}',
};
const FR_CA = { 'common.a.b.c': 'Québécois A' };
const DATA = /** @type {Record<string, Record<string, Record<string, string>>>} */ ({
  en: { common: EN, list: { 'list.row.title.label': 'Row' } },
  fr: { common: FR },
  'fr-CA': { common: FR_CA },
});
/** @param {Record<string, Record<string, Record<string, string>>>} [data] */
const loaderOf = (data = DATA) =>
  vi.fn(async (/** @type {string} */ lang, /** @type {string} */ ns) => data[lang]?.[ns] ?? null);

const make = (/** @type {object} */ o = {}) =>
  createI18n({ locale: 'fr-CA', loaders: loaderOf(), dev: false, ...o });

describe('lookup and fallback chain', () => {
  it('walks fr-CA -> fr -> en per key', async () => {
    const i18n = make();
    await i18n.load(['common']);
    expect(i18n.chain).toEqual(['fr-CA', 'fr', 'en']);
    expect(i18n.t('common.a.b.c')).toBe('Québécois A');
    expect(i18n.t('common.count.files.label', { count: 2 })).toBe('2 fichiers');
    expect(i18n.t('common.only.en.label')).toBe('Only English');
  });

  it('maps unsupported regions through the table', async () => {
    const i18n = createI18n({ locale: 'es-AR', loaders: loaderOf() });
    expect(i18n.locale).toBe('es');
    expect(createI18n({ locale: 'en-NZ', loaders: loaderOf() }).chain).toEqual(['en-AU', 'en']);
  });

  it('a workspace default language sits between the user chain and en', () => {
    const i18n = createI18n({ locale: 'fr', fallbackChain: ['es-MX'], loaders: loaderOf() });
    expect(i18n.chain).toEqual(['fr', 'es-MX', 'es', 'en']);
  });

  it('injects term tokens from common.term.* with |lower', async () => {
    const i18n = make({ locale: 'en' });
    await i18n.load(['common']);
    expect(i18n.t('common.create.term.label')).toBe('Create issue');
  });
});

describe('missing keys', () => {
  it('dev: warns once per key and renders the key; telemetry fires once', async () => {
    const warn = vi.fn();
    const onMissing = vi.fn();
    const i18n = make({ dev: true, warn, onMissing });
    await i18n.load(['common']);
    expect(i18n.t('common.nope.nope.nope')).toBe('common.nope.nope.nope');
    expect(i18n.t('common.nope.nope.nope')).toBe('common.nope.nope.nope');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(onMissing).toHaveBeenCalledTimes(1);
    expect(onMissing).toHaveBeenCalledWith({
      type: 'missing',
      key: 'common.nope.nope.nope',
      locale: 'fr-CA',
    });
  });

  it('prod: silent, falls back to en, reports a fallback to telemetry once', async () => {
    const warn = vi.fn();
    const onMissing = vi.fn();
    const i18n = make({ dev: false, warn, onMissing });
    await i18n.load(['common']);
    expect(i18n.t('common.only.en.label')).toBe('Only English');
    i18n.t('common.only.en.label');
    expect(warn).not.toHaveBeenCalled();
    expect(onMissing).toHaveBeenCalledTimes(1);
    expect(onMissing.mock.calls[0][0].type).toBe('fallback');
  });

  it('a regional locale falling to its base is not a missing translation', async () => {
    const onMissing = vi.fn();
    const i18n = make({ onMissing });
    await i18n.load(['common']);
    i18n.t('common.count.files.label', { count: 1 });
    expect(onMissing).not.toHaveBeenCalled();
  });

  it('never throws: bad params and broken messages degrade to the next language, then the key', async () => {
    const onError = vi.fn();
    const data = {
      en: { common: { 'common.x.y.z': 'ok {n}', 'common.bad.msg.x': '{oops' } },
      fr: { common: { 'common.x.y.z': 'oui {n, number}' } },
    };
    const i18n = createI18n({ locale: 'fr', loaders: loaderOf(data), onError, dev: false });
    await i18n.load(['common']);
    expect(i18n.t('common.x.y.z', { n: 'abc' })).toBe('ok abc');
    expect(i18n.t('common.bad.msg.x')).toBe('common.bad.msg.x');
    expect(i18n.t('common.x.y.z')).toBe('common.x.y.z');
    expect(onError.mock.calls.map((c) => c[0].type)).toEqual(['format', 'parse', 'format']);
    expect(i18n.t(/** @type {any} */ (undefined))).toBe('undefined');
  });
});

describe('lazy loading', () => {
  it('loads each (lang, ns) once, only when asked, and de-duplicates concurrent calls', async () => {
    const loader = loaderOf();
    const i18n = createI18n({ locale: 'fr', loaders: loader });
    expect(loader).not.toHaveBeenCalled();
    await Promise.all([i18n.load(['common']), i18n.load(['common'])]);
    await i18n.load(['common']);
    expect(loader.mock.calls.map((c) => c.join('/')).sort()).toEqual(['en/common', 'fr/common']);
    await i18n.load(['list']);
    expect(loader).toHaveBeenCalledWith('en', 'list');
  });

  it('reports a failure without throwing, does not cache it, and retries', async () => {
    let fail = true;
    const loader = vi.fn(async (/** @type {string} */ lang, /** @type {string} */ ns) => {
      if (lang === 'en' && fail) throw new Error('network down');
      return DATA[lang]?.[ns] ?? null;
    });
    const onError = vi.fn();
    const i18n = createI18n({ locale: 'en', loaders: loader, onError, dev: false });
    const first = await i18n.load(['common']);
    expect(first.ok).toBe(false);
    expect(first.failed).toHaveLength(1);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'load', lang: 'en', ns: 'common' }),
    );
    expect(i18n.t('common.a.b.c')).toBe('common.a.b.c');
    fail = false;
    const retry = await i18n.load(['common']);
    expect(retry.ok).toBe(true);
    expect(i18n.t('common.a.b.c')).toBe('English A');
  });

  it('a missing regional file (null) is not an error', async () => {
    const onError = vi.fn();
    const i18n = createI18n({
      locale: 'fr-CA',
      loaders: loaderOf({ en: { common: EN } }),
      onError,
    });
    expect((await i18n.load(['common'])).ok).toBe(true);
    expect(onError).not.toHaveBeenCalled();
  });

  it('rejects malformed catalogues as failures, ignores $meta and non-strings', async () => {
    const loader = vi.fn(async (/** @type {string} */ _l, /** @type {string} */ ns) =>
      ns === 'bad' ? ['x'] : { $meta: { ns: 'common' }, 'common.k.k.k': 'v', 'common.n.n.n': 5 },
    );
    const i18n = createI18n({ locale: 'en', loaders: loader });
    expect((await i18n.load(['bad'])).ok).toBe(false);
    await i18n.load(['common']);
    expect(i18n.t('common.k.k.k')).toBe('v');
    expect(i18n.has('common.n.n.n')).toBe(false);
  });
});

describe('locale switching', () => {
  it('switches at runtime without a reload, notifying subscribers once the new catalogue is ready', async () => {
    const i18n = createI18n({ locale: 'en', loaders: loaderOf() });
    await i18n.load(['common']);
    const seen = vi.fn();
    i18n.subscribe(() => seen(i18n.locale, i18n.t('common.a.b.c')));
    const r = await i18n.setLocale('fr');
    expect(r.ok).toBe(true);
    expect(seen).toHaveBeenCalledWith('fr', 'Français A');
    expect(i18n.getSnapshot()).toMatchObject({ locale: 'fr', dir: 'ltr' });
  });

  it('stays on the old locale when the new one cannot load, and succeeds on retry', async () => {
    let down = true;
    const loader = vi.fn(async (/** @type {string} */ lang, /** @type {string} */ ns) => {
      if (lang === 'fr' && down) throw new Error('offline');
      return DATA[lang]?.[ns] ?? null;
    });
    const i18n = createI18n({ locale: 'en', loaders: loader });
    await i18n.load(['common']);
    const before = i18n.getSnapshot();
    expect((await i18n.setLocale('fr')).ok).toBe(false);
    expect(i18n.locale).toBe('en');
    expect(i18n.getSnapshot()).toBe(before);
    down = false;
    expect((await i18n.setLocale('fr')).ok).toBe(true);
    expect(i18n.t('common.a.b.c')).toBe('Français A');
  });

  it('the latest switch wins when requests overlap', async () => {
    const gates = /** @type {Record<string, () => void>} */ ({});
    const loader = vi.fn(
      (/** @type {string} */ lang, /** @type {string} */ ns) =>
        new Promise((resolve) => {
          if (lang === 'fr') gates.fr = () => resolve(DATA.fr[ns]);
          else resolve(DATA[lang]?.[ns] ?? null);
        }),
    );
    const i18n = createI18n({ locale: 'en', loaders: loader });
    await i18n.load(['common']);
    const slow = i18n.setLocale('fr');
    const fast = await i18n.setLocale('en-GB');
    gates.fr();
    expect((await slow).superseded).toBe(true);
    expect(fast.ok).toBe(true);
    expect(i18n.locale).toBe('en-GB');
  });

  it('reports dir for RTL locales and the pseudo-RTL locale', async () => {
    const i18n = createI18n({ locale: 'en', loaders: loaderOf() });
    await i18n.setLocale('ar');
    expect(i18n.dir).toBe('rtl');
    await i18n.setLocale('ar-XB');
    expect(i18n.dir).toBe('rtl');
    expect(i18n.chain).toEqual(['ar-XB', 'en']);
    await i18n.setLocale('en');
    expect(i18n.dir).toBe('ltr');
  });

  it('builds pseudo catalogues from en on the fly', async () => {
    const i18n = createI18n({ locale: 'en-XA', loaders: loaderOf() });
    await i18n.load(['common']);
    expect(i18n.t('common.a.b.c')).toMatch(/^\[Éñĝľíšĥ Á~+\]$/);
    expect(i18n.t('common.count.files.label', { count: 3 })).toContain('3');
  });

  it('dispose drops listeners', () => {
    const i18n = createI18n({ locale: 'en', loaders: loaderOf() });
    const off = i18n.subscribe(() => {});
    expect(i18n.listenerCount).toBe(1);
    off();
    expect(i18n.listenerCount).toBe(0);
    i18n.subscribe(() => {});
    i18n.dispose();
    expect(i18n.listenerCount).toBe(0);
  });

  it('a throwing listener does not break the others', async () => {
    const onError = vi.fn();
    const i18n = createI18n({ locale: 'en', loaders: loaderOf(), onError });
    const ok = vi.fn();
    i18n.subscribe(() => {
      throw new Error('boom');
    });
    i18n.subscribe(ok);
    await i18n.load(['common']);
    expect(ok).toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ type: 'listener' }));
  });
});

describe('formatters follow the injected locale and zone', () => {
  it('formats ICU dates in the injected time zone and numbers in the formatting locale', async () => {
    const data = {
      en: {
        common: {
          'common.d.d.d': '{d, date, ::yMMMdjm} {n, number}',
          'common.p.p.p': '{c, plural, one {# item} other {# items}}',
        },
      },
    };
    const i18n = createI18n({
      locale: 'en',
      loaders: loaderOf(data),
      timeZone: 'Asia/Tokyo',
      formatLocale: 'de-DE',
    });
    await i18n.load(['common']);
    const d = Date.UTC(2026, 11, 9, 20, 30);
    expect(i18n.t('common.d.d.d', { d, n: 1234.5 })).toContain('10');
    expect(i18n.t('common.d.d.d', { d, n: 1234.5 })).toContain('1.234,5');
    expect(i18n.t('common.p.p.p', { c: 1234 })).toBe('1.234 items');
    i18n.setFormat({ timeZone: 'America/Los_Angeles', formatLocale: 'en-US' });
    expect(i18n.t('common.d.d.d', { d, n: 1234.5 })).toContain('12:30');
  });
});

describe('locale resolution', () => {
  it('routes the constructor and setLocale through resolveLocale', async () => {
    const i18n = createI18n({ locale: 'en_gb', loaders: loaderOf() });
    expect(i18n.locale).toBe('en-GB');
    expect(createI18n({ locale: 'zz-ZZ', loaders: loaderOf() }).locale).toBe('en');
    expect(createI18n({ locale: 'not a tag!', loaders: loaderOf() }).locale).toBe('en');
    await i18n.setLocale('FR_ca');
    expect(i18n.locale).toBe('fr-CA');
    await i18n.setLocale('es-419');
    expect(i18n.locale).toBe('es-MX');
    await i18n.setLocale('zz');
    expect(i18n.locale).toBe('en');
    expect(i18n.dir).toBe('ltr');
  });
});
