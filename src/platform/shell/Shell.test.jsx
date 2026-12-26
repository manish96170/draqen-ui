import { StrictMode, act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import shell from '../../../locales/en/shell.json';
import dnd from '../../../locales/en/dnd.json';
import { createI18n } from '@/platform/i18n/runtime.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createMemoryHistory } from '@/platform/router/history.js';
import { createRouter } from '@/platform/router/router.js';
import { RouterProvider } from '@/platform/router/react.jsx';
import { Shell } from './Shell.jsx';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;

const CATALOGS = /** @type {Record<string, Record<string, string>>} */ ({
  shell,
  dnd,
  demo: { 'demo.nav.home.label': 'Demo home', 'demo.nav.other.label': 'Demo other' },
});
const loaders = async (/** @type {string} */ lang, /** @type {string} */ ns) =>
  lang === 'en' ? (CATALOGS[ns] ?? null) : null;

const Page = () => <p>page</p>;
const routes = [
  { id: 'demo.home', path: '/', title: () => 'Home title', chunk: async () => ({ default: Page }) },
  { id: 'demo.other', path: '/other', chunk: async () => ({ default: Page }) },
];

/** @type {import('./nav.js').ShellNav} */
const nav = {
  groups: [
    {
      group: 'personal',
      items: [
        {
          id: 'demo.home',
          labelKey: 'demo.nav.home.label',
          routeId: 'demo.home',
          to: '/',
          featureId: 'demo',
        },
        {
          id: 'demo.other',
          labelKey: 'demo.nav.other.label',
          routeId: 'demo.other',
          to: '/other',
          featureId: 'demo',
        },
      ],
    },
    { group: 'mystery', items: [] },
  ],
  settingsTo: '/other',
  namespaces: ['demo'],
};

/** @type {import('react-dom/client').Root | null} */
let root = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.replaceChildren();
});

/** @param {Partial<import('react').ComponentProps<typeof Shell>>} [props] */
async function mount(props = {}) {
  const i18n = createI18n({ locale: 'en', loaders });
  await i18n.load(['shell']);
  const router = createRouter({ routes, history: createMemoryHistory('/'), basePath: '' });
  await router.start('/');
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  await act(async () =>
    root?.render(
      <StrictMode>
        <I18nProvider i18n={i18n}>
          <RouterProvider router={router}>
            <Shell mode="standalone" mount="light" debug={false} nav={nav} {...props} />
          </RouterProvider>
        </I18nProvider>
      </StrictMode>,
    ),
  );
  await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
  return { host, router };
}

const click = (/** @type {Element} */ el) =>
  act(
    async () =>
      void el.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      ),
  );

describe('Shell landmarks', () => {
  it('renders banner, labelled navigation, main and a hidden footer slot', async () => {
    const { host } = await mount();
    expect(host.querySelector('header[data-dq-slot=header]')).not.toBeNull();
    expect(host.querySelector('nav[data-dq-slot=sidebar]')?.getAttribute('aria-label')).toBe(
      'Main navigation',
    );
    expect(host.querySelector('main#main')).not.toBeNull();
    const footer = /** @type {HTMLElement} */ (host.querySelector('footer[data-dq-slot=footer]'));
    expect(footer.hidden).toBe(true);
    expect(footer.hasAttribute('aria-label')).toBe(false);
  });

  it('shows the footer slot with a label when content is given', async () => {
    const { host } = await mount({ slots: { footer: <span>legal</span> } });
    const footer = /** @type {HTMLElement} */ (host.querySelector('footer'));
    expect(footer.hidden).toBe(false);
    expect(footer.getAttribute('aria-label')).toBe('Page footer');
    expect(footer.textContent).toBe('legal');
  });

  it('puts the top bar slot into the banner and the settings slot into the sidebar', async () => {
    const { host } = await mount({ slots: { topBar: <b>tools</b>, settings: <i>mine</i> } });
    expect(host.querySelector('header [data-dq-slot-content=topbar]')?.textContent).toBe('tools');
    expect(host.querySelector('nav [data-dq-slot-content=settings]')?.textContent).toBe('mine');
  });
});

describe('Shell navigation', () => {
  it('lists nav items as links with the translated label and marks the current page', async () => {
    const { host } = await mount();
    const links = [...host.querySelectorAll('nav ul a')];
    expect(links.map((a) => a.textContent)).toEqual(['Demo home', 'Demo other']);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual(['page', null]);
    expect(host.querySelector('nav h2')?.textContent).toBe('Personal');
    expect(host.querySelectorAll('nav h2')).toHaveLength(1);
  });

  it('navigates through the router Link and moves aria-current', async () => {
    const { host, router } = await mount();
    const other = /** @type {HTMLAnchorElement} */ (host.querySelectorAll('nav ul a')[1]);
    await click(other);
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
    expect(router.getState().path).toBe('/other');
    expect(other.getAttribute('aria-current')).toBe('page');
  });

  it('renders the default settings link when the registry has a settings page', async () => {
    const { host } = await mount();
    const link = host.querySelector('[data-dq-slot-content=settings] a');
    expect(link?.textContent).toBe('Settings');
    expect(link?.getAttribute('href')).toBe('/settings');
  });

  it('always offers platform settings even without a feature settings page', async () => {
    const { host } = await mount({ nav: { ...nav, settingsTo: null } });
    expect(host.querySelector('[data-dq-slot-content=settings] a')?.getAttribute('href')).toBe(
      '/settings',
    );
  });
});

describe('Shell top bar', () => {
  it('shows the route title', async () => {
    const { host } = await mount();
    expect(host.querySelector('header p')?.textContent).toBe('Home title');
  });

  it('falls back to the product name when the route has no title', async () => {
    const { host, router } = await mount();
    await act(async () => void (await router.navigate('/other')));
    expect(host.querySelector('header p')?.textContent).toBe('Draqen');
  });

  it('toggles the navigation with correct aria state and closes on Escape', async () => {
    const { host } = await mount();
    const toggle = /** @type {HTMLButtonElement} */ (host.querySelector('header button'));
    const sidebar = /** @type {HTMLElement} */ (host.querySelector('nav'));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(sidebar.id);
    expect(toggle.getAttribute('aria-label')).toBe('Open navigation');
    await click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Close navigation');
    expect(sidebar.hasAttribute('data-open')).toBe(true);
    await act(
      async () =>
        void sidebar.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
    );
    expect(sidebar.hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(toggle);
  });

  it('closes the navigation after a navigation', async () => {
    const { host, router } = await mount();
    await click(/** @type {Element} */ (host.querySelector('header button')));
    await act(async () => void (await router.navigate('/other')));
    expect(host.querySelector('nav')?.hasAttribute('data-open')).toBe(false);
  });

  it('moves focus to main from the skip link', async () => {
    const { host } = await mount();
    await click(/** @type {Element} */ (host.querySelector('a.dq-skip')));
    expect(document.activeElement).toBe(host.querySelector('main'));
  });
});

describe('Shell sidebar customise', () => {
  it('toggles customise mode, hides an item and persists through the store', async () => {
    const { createLayoutStore, createMemoryLayoutAdapter } = await import(
      './Sidebar/layout-store.js'
    );
    const store = createLayoutStore(createMemoryLayoutAdapter(), { delay: 0 });
    const { host } = await mount({ layoutStore: store });
    const start = /** @type {HTMLButtonElement} */ (
      [...host.querySelectorAll('nav button')].find((b) => b.textContent === 'Customize sidebar')
    );
    await click(start);
    const find = () => host.querySelector('button[aria-label="Hide Demo other"]');
    for (let i = 0; i < 50 && !find(); i++)
      await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
    const hide = /** @type {HTMLButtonElement} */ (find());
    await click(hide);
    expect(store.get()).toMatchObject({ v: 1 });
    await click(start);
    expect([...host.querySelectorAll('nav ul a')].map((a) => a.textContent)).toEqual(['Demo home']);
  });
});

describe('Shell sidebar customise a11y', () => {
  it('labels a hidden item Show, and a moved item keeps focus', async () => {
    const { createLayoutStore, createMemoryLayoutAdapter } = await import(
      './Sidebar/layout-store.js'
    );
    const store = createLayoutStore(createMemoryLayoutAdapter(), { delay: 0 });
    const { host } = await mount({ layoutStore: store });
    await click(
      /** @type {Element} */ (
        [...host.querySelectorAll('nav button')].find((b) => b.textContent === 'Customize sidebar')
      ),
    );
    const find = (/** @type {string} */ q) => host.querySelector(q);
    for (let i = 0; i < 50 && !find('button[aria-label="Hide Demo other"]'); i++)
      await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
    await click(/** @type {Element} */ (find('button[aria-label="Hide Demo other"]')));
    expect(find('button[aria-label="Show Demo other"]')).not.toBeNull();
    expect(find('button[aria-label="Hide Demo other"]')).toBeNull();
    for (let i = 0; i < 50 && !find('button[aria-label="Move Demo home down"]'); i++)
      await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
    await click(/** @type {Element} */ (find('button[aria-label="Move Demo home down"]')));
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
    expect(/** @type {HTMLElement} */ (document.activeElement).dataset.reorderId).toBe('demo.home');
  });
});

describe('Shell sidebar save failure', () => {
  it('says politely that a failed save was undone', async () => {
    const { createLayoutStore } = await import('./Sidebar/layout-store.js');
    const store = createLayoutStore(
      { get: () => null, set: () => Promise.reject(new Error('x')) },
      { delay: 0 },
    );
    const { host } = await mount({ layoutStore: store });
    store.set(/** @type {any} */ ({ v: 1 }));
    await act(async () => void (await store.flush()));
    expect(host.querySelector('nav [role=status]')?.textContent).toBe(
      'Your sidebar change could not be saved and was undone.',
    );
  });
});
