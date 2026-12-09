import { StrictMode, act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { createI18n } from './runtime.js';
import { I18nProvider, useFormat, useLocale, useNamespaces, useT } from './react.js';
import { renderParts, safeHref } from './rich.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;

const DATA = /** @type {Record<string, Record<string, Record<string, string>>>} */ ({
  en: {
    common: {
      'common.hello.title.label': 'Hello {name}',
      'common.items.count.label': '{count, plural, one {# item} other {# items}}',
      'common.rich.body.label': 'Read <b>this</b> and <i>that</i> or <link>the docs</link>',
    },
  },
  fr: { common: { 'common.hello.title.label': 'Bonjour {name}' } },
  ar: { common: { 'common.hello.title.label': 'مرحبا {name}' } },
});
const loaders = async (/** @type {string} */ l, /** @type {string} */ n) => DATA[l]?.[n] ?? null;

/** @type {import('react-dom/client').Root | null} */
let root = null;
let host = document.createElement('div');
afterEach(() => {
  act(() => root?.unmount());
  root = null;
});

/** @param {import('react').ReactNode} node */
function mount(node) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(<StrictMode>{node}</StrictMode>));
}

function Probe() {
  const t = useT();
  const { locale, dir, setLocale, supported } = useLocale();
  const fmt = useFormat();
  return (
    <div data-testid="p" data-dir={dir}>
      <span id="msg">{t('common.hello.title.label', { name: 'Ada' })}</span>
      <span id="n">{t('common.items.count.label', { count: 1 })}</span>
      <span id="num">{fmt.number(1234.5)}</span>
      <span id="loc">{locale}</span>
      <span id="count">{supported.length}</span>
      <button id="fr" onClick={() => setLocale('fr')} />
      <button id="ar" onClick={() => setLocale('ar')} />
    </div>
  );
}

const text = (/** @type {string} */ id) => host.querySelector(`#${id}`)?.textContent;

describe('hooks', () => {
  it('re-render when the locale changes and when catalogues load', async () => {
    const i18n = createI18n({ locale: 'en', loaders, dev: false });
    mount(
      <I18nProvider i18n={i18n}>
        <Probe />
      </I18nProvider>,
    );
    expect(text('msg')).toBe('common.hello.title.label');
    await act(() => i18n.load(['common']));
    expect(text('msg')).toBe('Hello Ada');
    expect(text('count')).toBe('8');
    await act(async () =>
      host.querySelector('#fr')?.dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );
    expect(text('loc')).toBe('fr');
    expect(text('msg')).toBe('Bonjour Ada');
    expect(text('num')).toContain('1');
    await act(async () =>
      host.querySelector('#ar')?.dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );
    expect(host.querySelector('[data-testid=p]')?.getAttribute('data-dir')).toBe('rtl');
    expect(text('msg')).toBe('مرحبا Ada');
  });

  it('useT identity is stable until the locale changes', async () => {
    const i18n = createI18n({ locale: 'en', loaders, dev: false });
    await i18n.load(['common']);
    /** @type {unknown[]} */
    const seen = [];
    function Spy() {
      seen.push(useT());
      return null;
    }
    mount(
      <I18nProvider i18n={i18n}>
        <Spy />
      </I18nProvider>,
    );
    const count = seen.length;
    expect(new Set(seen).size).toBe(1);
    await act(() => i18n.setLocale('fr'));
    expect(seen.length).toBeGreaterThan(count);
    expect(seen.at(-1)).not.toBe(seen[0]);
  });

  it('unsubscribes on unmount', async () => {
    const i18n = createI18n({ locale: 'en', loaders, dev: false });
    mount(
      <I18nProvider i18n={i18n}>
        <Probe />
      </I18nProvider>,
    );
    expect(i18n.listenerCount).toBeGreaterThan(0);
    act(() => root?.unmount());
    root = null;
    expect(i18n.listenerCount).toBe(0);
  });

  it('useNamespaces loads on mount', async () => {
    const i18n = createI18n({ locale: 'en', loaders, dev: false });
    function Page() {
      useNamespaces(['common']);
      return <span id="m">{useT()('common.hello.title.label', { name: 'Z' })}</span>;
    }
    mount(
      <I18nProvider i18n={i18n}>
        <Page />
      </I18nProvider>,
    );
    await act(async () => {});
    expect(text('m')).toBe('Hello Z');
  });

  it('throws a clear error without a provider', () => {
    const spy = console.error;
    console.error = () => {};
    expect(() => renderToStaticMarkup(<Probe />)).toThrow(/I18nProvider/);
    console.error = spy;
  });
});

describe('rich text and injection', () => {
  const setup = async () => {
    const i18n = createI18n({ locale: 'en', loaders, dev: false });
    await i18n.load(['common']);
    return i18n;
  };

  it('renders allowlisted tags as elements and links only with a safe href', async () => {
    const i18n = await setup();
    function R() {
      const t = useT();
      return t.rich('common.rich.body.label', {}, { link: { href: 'https://example.com/docs' } });
    }
    const html = renderToStaticMarkup(
      <I18nProvider i18n={i18n}>
        <R />
      </I18nProvider>,
    );
    expect(html).toBe(
      'Read <b>this</b> and <i>that</i> or <a href="https://example.com/docs" rel="noopener noreferrer">the docs</a>',
    );
  });

  it.each([
    ['javascript:alert(1)'],
    ['JaVaScRiPt:alert(1)'],
    [' javascript:alert(1)'],
    ['java\nscript:alert(1)'],
    ['data:text/html,<script>alert(1)</script>'],
    ['//evil.example/x'],
    ['/\\evil.example'],
    ['vbscript:x'],
    ['http://insecure.example'],
    [''],
    [undefined],
    [/** @type {any} */ ({ toString: () => 'https://x.example' })],
  ])('drops the anchor (keeps the text) for href %j', async (href) => {
    const i18n = await setup();
    const html = renderToStaticMarkup(
      renderParts(i18n.parts('common.rich.body.label'), {
        link: { href: /** @type {any} */ (href) },
      }),
    );
    expect(html).not.toContain('<a');
    expect(html).toContain('the docs');
  });

  it.each([
    ['https://example.com/a?b=1'],
    ['mailto:help@example.com'],
    ['/settings/profile'],
    ['../x'],
    ['#section'],
    ['x/y'],
  ])('accepts href %s', (href) => expect(safeHref(href)).toBe(href));

  it('escapes hostile argument values and message-like text; no raw HTML ever reaches the DOM', async () => {
    const i18n = await setup();
    const evil = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
    function R() {
      const t = useT();
      return (
        <p>
          {t.rich('common.rich.body.label', { name: evil })}
          {t('common.hello.title.label', { name: evil })}
        </p>
      );
    }
    mount(
      <I18nProvider i18n={i18n}>
        <R />
      </I18nProvider>,
    );
    expect(host.querySelector('img,script')).toBeNull();
    expect(host.textContent).toContain(evil);
  });

  it('never uses dangerouslySetInnerHTML in the i18n sources', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const dir = `${process.cwd()}/src/platform/i18n/`;
    for (const f of readdirSync(dir).filter(
      (n) => /\.(js|jsx)$/.test(n) && !n.includes('.test.'),
    )) {
      const code = readFileSync(dir + f, 'utf8')
        .split('\n')
        .filter((l) => !/^\s*(\/\/|\*)/.test(l))
        .join('\n');
      expect(code).not.toMatch(/dangerouslySetInnerHTML|innerHTML\s*=/);
    }
  });
});
