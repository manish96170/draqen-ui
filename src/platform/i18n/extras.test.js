import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyDirection, bindRoot } from './rtl.js';
import { pseudoCatalog, pseudoMessage } from './pseudo.js';
import { parse } from './icu-parse.js';
import { inspect } from './icu-inspect.js';
import {
  BOOT_NAMESPACES,
  loadRouteNamespaces,
  namespacesForFeatures,
  namespacesForRoute,
} from './features.js';
import { createI18n } from './runtime.js';
import { createRegistry } from '../features/registry.js';
import { defineFeature } from '../features/defineFeature.js';

afterEach(() => document.body.replaceChildren());

describe('rtl', () => {
  it('sets lang, dir and an inline important direction on our own root only', () => {
    const el = document.createElement('div');
    document.body.append(el);
    document.documentElement.setAttribute('dir', 'ltr');
    applyDirection(el, 'ar');
    expect(el.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('lang')).toBe('ar');
    expect(el.style.getPropertyValue('direction')).toBe('rtl');
    expect(el.style.getPropertyPriority('direction')).toBe('important');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    applyDirection(el, 'fr-CA');
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('bindRoot follows locale changes and stops after unbind (also inside a shadow root)', async () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const el = document.createElement('div');
    root.append(el);
    const i18n = createI18n({ locale: 'en', loaders: async () => null });
    const unbind = bindRoot(i18n, el);
    expect(el.getAttribute('dir')).toBe('ltr');
    await i18n.setLocale('ar');
    expect(el.getAttribute('dir')).toBe('rtl');
    unbind();
    expect(i18n.listenerCount).toBe(0);
    await i18n.setLocale('en');
    expect(el.getAttribute('dir')).toBe('rtl');
  });
});

describe('bindRoot only reacts to locale changes', () => {
  it('a namespace load (publish without a locale change) does not rewrite the root', async () => {
    const el = document.createElement('div');
    const i18n = createI18n({ locale: 'en', loaders: async () => null });
    const unbind = bindRoot(i18n, el);
    applyDirection(el, 'ar');
    await i18n.load([]);
    i18n.setFormat({ timeZone: 'UTC' });
    expect(el.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('lang')).toBe('ar');
    await i18n.setLocale('fr');
    expect(el.getAttribute('lang')).toBe('fr');
    unbind();
  });
});

describe('pseudo-locales', () => {
  const SRC =
    '{count, plural, one {# <b>file</b> for {name}} other {# files for {name}}} {term.issue.one|lower} {d, date, ::yMMMd}';

  it.each(['en-XA', 'en-XL', 'ar-XB'])('%s keeps the ICU structure intact', (kind) => {
    const out = pseudoMessage(SRC, /** @type {any} */ (kind));
    const a = inspect(parse(SRC));
    const b = inspect(parse(out));
    expect([...b.args]).toEqual([...a.args]);
    expect([...b.tags]).toEqual([...a.tags]);
    expect([...b.terms]).toEqual([...a.terms]);
    expect(b.plurals[0].selectors).toEqual(a.plurals[0].selectors);
  });

  it('en-XA wraps in brackets, accents letters and pads about 40 percent', () => {
    const out = pseudoMessage('Save changes', 'en-XA');
    expect(out).toMatch(/^\[Šáṽé çĥáñĝéš~+\]$/);
    expect(out.length).toBeGreaterThan('Save changes'.length * 1.4);
  });

  it('en-XL roughly doubles the text and ar-XB wraps in bidi controls', () => {
    expect(pseudoMessage('Save changes', 'en-XL').length).toBeGreaterThanOrEqual(24);
    const rtl = pseudoMessage('Save', 'ar-XB');
    expect(rtl.startsWith('\u202E') && rtl.endsWith('\u202C')).toBe(true);
  });

  it('quotes literal braces and apostrophes so the result re-parses', () => {
    const out = pseudoMessage("Don''t '{'panic'}' it's", 'en-XA');
    expect(() => parse(out)).not.toThrow();
  });

  it('bad messages and metadata do not break a catalogue', () => {
    const out = pseudoCatalog(
      { $meta: {}, 'a.b.c': 'ok', 'a.b.d': '{broken', 'a.b.e': 4 },
      'en-XA',
    );
    expect(Object.keys(out)).toEqual(['a.b.c', 'a.b.d']);
    expect(out['a.b.d']).toBe('[a.b.d]');
  });
});

describe('feature registry wiring', () => {
  const reg = createRegistry([
    defineFeature({
      id: 'alpha',
      routes: [{ id: 'alpha-home', path: '/alpha', chunk: () => import('./index.js') }],
      i18n: ['alpha', 'shared_x'],
    }),
    defineFeature({
      id: 'beta',
      routes: [{ id: 'beta-home', path: '/beta', chunk: () => import('./index.js') }],
      i18n: ['beta'],
    }),
  ]);

  it('maps a route to its feature namespaces', () => {
    expect(namespacesForRoute(reg, 'alpha-home')).toEqual(['alpha', 'shared_x']);
    expect(namespacesForRoute(reg, 'nope')).toEqual([]);
    expect(namespacesForRoute(reg, 'beta-home', (id) => id !== 'beta')).toEqual([]);
    expect(namespacesForFeatures(reg)).toEqual(['alpha', 'beta', 'shared_x']);
    expect(namespacesForFeatures(reg, (id) => id === 'beta')).toEqual(['beta']);
  });

  it('loads the boot set plus the route namespaces on route entry, nothing for other features', async () => {
    const loader = vi.fn(async () => null);
    const i18n = createI18n({ locale: 'en', loaders: loader });
    await loadRouteNamespaces(i18n, reg, 'alpha-home');
    const loaded = loader.mock.calls
      .map((c) => /** @type {string[]} */ (/** @type {unknown} */ (c))[1])
      .sort();
    expect(loaded).toEqual([...BOOT_NAMESPACES, 'alpha', 'shared_x'].sort());
    expect(loaded).not.toContain('beta');
  });
});
