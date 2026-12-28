import { StrictMode, act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import tour from '../../../locales/en/tour.json';
import { createI18n } from '@/platform/i18n/runtime.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import { axeViolations } from '@/ui-kit/test/axe.js';
import { fixtureStrings, fixtureTour } from './fixtures.js';
import { TourLayer } from './TourLayer.jsx';
import { TourRunner } from './TourRunner.jsx';
import { createTourRegistry } from './tour-registry.js';
import { createTourSettings } from './tour-settings.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@floating-ui/dom', () => ({
  autoUpdate: (/** @type {any} */ _a, /** @type {any} */ _f, /** @type {() => void} */ update) => {
    update();
    return () => {};
  },
  computePosition: async () => ({ x: 10, y: 20 }),
  flip: () => ({}),
  offset: () => ({}),
  shift: () => ({}),
}));

const CAT = { ...tour, ...fixtureStrings };
/** @param {'ltr' | 'rtl'} [dir] */
async function makeI18n(dir = 'ltr') {
  const i18n = createI18n({
    locale: 'en',
    dev: false,
    loaders: async (/** @type {string} */ l, /** @type {string} */ ns) =>
      l === 'en' && ns === 'tour' ? CAT : null,
  });
  await i18n.load(['tour']);
  if (dir === 'rtl')
    vi.spyOn(i18n, 'getSnapshot').mockReturnValue({ ...i18n.getSnapshot(), dir: 'rtl' });
  return i18n;
}

function Page() {
  return (
    <main>
      <button type="button" data-tour-id="fixture.page.first">
        first
      </button>
      <button type="button" data-tour-id="fixture.page.second">
        second
      </button>
      <button type="button" data-tour-id="fixture.page.third">
        third
      </button>
    </main>
  );
}

/** @type {(() => void)[]} */
const cleanups = [];
afterEach(() => {
  for (const fn of cleanups.splice(0)) fn();
  vi.restoreAllMocks();
});
beforeEach(() => {
  globalThis.matchMedia ??= /** @type {any} */ (
    () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  );
});

const flush = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
/** @param {import('react').ReactNode} node @param {'ltr' | 'rtl'} [dir] */
async function mount(node, dir) {
  const i18n = await makeI18n(dir);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  /** @param {import('react').ReactNode} n */
  const render = (n) =>
    act(() =>
      root.render(
        <StrictMode>
          <I18nProvider i18n={i18n}>{n}</I18nProvider>
        </StrictMode>,
      ),
    );
  render(node);
  cleanups.push(() => {
    act(() => root.unmount());
    host.remove();
  });
  await flush();
  return { host, render };
}
const q = (/** @type {string} */ s) => /** @type {HTMLElement} */ (document.querySelector(s));
const dialog = () => document.querySelector('[role="dialog"]');
const title = () => document.querySelector('.dq-tour__title')?.textContent;
const btn = (/** @type {string} */ name) =>
  /** @type {HTMLElement} */ (
    [...document.querySelectorAll('button')].find(
      (b) => b.textContent === name || b.getAttribute('aria-label') === name,
    )
  );
const click = async (/** @type {HTMLElement} */ el) => {
  act(() => el.click());
  await flush();
};
const key = async (/** @type {Element} */ el, /** @type {string} */ k, init = {}) => {
  act(() => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
    );
  });
  await flush();
};

/** @param {any} [props] */
const tourEl = (props = {}) => (
  <>
    <Page />
    <TourLayer tour={fixtureTour} root={document.body} onFinish={() => {}} waitMs={30} {...props} />
  </>
);

describe('TourLayer', () => {
  it('shows the first step with progress, describes the target and announces', async () => {
    await mount(tourEl());
    expect(title()).toBe('First');
    expect(dialog()?.getAttribute('aria-modal')).toBe('false');
    expect(document.querySelector('.dq-tour__progress')?.textContent).toBe('1 of 3');
    expect(document.querySelector('[role="status"]')?.textContent).toBe('Step 1 of 3: First');
    expect(q('[data-tour-id="fixture.page.first"]').getAttribute('aria-describedby')).toBe(
      dialog()?.id,
    );
  });

  it('Next and Back move through the steps; an action step advances on the real click', async () => {
    const onFinish = vi.fn();
    await mount(tourEl({ onFinish }));
    await click(btn('Next'));
    expect(title()).toBe('Second');
    expect(btn('Skip step')).toBeTruthy();
    expect(btn('Next')).toBeUndefined();
    await click(btn('Back'));
    expect(title()).toBe('First');
    await click(btn('Next'));
    await click(q('[data-tour-id="fixture.page.second"]'));
    expect(title()).toBe('Third');
    await click(btn('Done'));
    expect(onFinish).toHaveBeenCalledWith('completed');
    expect(document.querySelector('[data-dq-tour]')).toBeNull();
    expect(q('[data-tour-id="fixture.page.third"]').hasAttribute('aria-describedby')).toBe(false);
  });

  it('Escape closes as dismissed; arrow keys on the card navigate', async () => {
    const onFinish = vi.fn();
    await mount(tourEl({ onFinish, focusCard: true }));
    expect(document.activeElement).toBe(dialog());
    await key(/** @type {Element} */ (dialog()), 'ArrowRight');
    expect(title()).toBe('Second');
    await key(/** @type {Element} */ (dialog()), 'ArrowLeft');
    expect(title()).toBe('First');
    await key(/** @type {Element} */ (dialog()), 'Escape');
    expect(onFinish).toHaveBeenCalledWith('dismissed');
  });

  it('ignores keys while an IME composes', async () => {
    await mount(tourEl({ focusCard: true }));
    act(() => {
      const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      Object.defineProperty(e, 'isComposing', { value: true });
      dialog()?.dispatchEvent(e);
    });
    expect(dialog()).toBeTruthy();
  });

  it('RTL swaps the arrow keys', async () => {
    await mount(tourEl(), 'rtl');
    expect(q('[data-dq-tour]').getAttribute('dir')).toBe('rtl');
    await key(/** @type {Element} */ (dialog()), 'ArrowRight');
    expect(title()).toBe('First');
    await key(/** @type {Element} */ (dialog()), 'ArrowLeft');
    expect(title()).toBe('Second');
  });

  it('a missing required target pauses with a Resume chip; an optional one is skipped', async () => {
    const def = {
      id: 'x.y',
      steps: [
        { ...fixtureTour.steps[0], id: 'gone', target: 'fixture.page.gone', optional: true },
        { ...fixtureTour.steps[2], id: 'miss', target: 'fixture.page.missing' },
      ],
    };
    await mount(tourEl({ tour: def }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 120));
    });
    expect(document.body.textContent).toContain('This step is not available right now.');
    expect(btn('Resume tour')).toBeTruthy();
  });

  it('Resume on a still-missing anchor is bounded; Skip step then finishes the tour', async () => {
    const onFinish = vi.fn();
    const def = {
      id: 'x.y',
      steps: [{ ...fixtureTour.steps[2], id: 'miss', target: 'fixture.page.missing' }],
    };
    await mount(tourEl({ tour: def, onFinish }));
    const wait = () =>
      act(async () => {
        await new Promise((r) => setTimeout(r, 120));
      });
    await wait();
    for (let i = 0; i < 2; i++) {
      await click(btn('Resume tour'));
      await wait();
      expect(document.body.textContent).toContain('This step is not available right now.');
    }
    expect(btn('Resume tour')).toBeUndefined();
    await click(btn('Done'));
    expect(onFinish).toHaveBeenCalledWith('completed');
  });

  it('restores focus on close', async () => {
    const { render } = await mount(<Page />);
    q('[data-tour-id="fixture.page.third"]').focus();
    render(tourEl({ focusCard: true }));
    await flush();
    expect(document.activeElement).toBe(dialog());
    render(<Page />);
    await flush();
    expect(document.activeElement).toBe(q('[data-tour-id="fixture.page.third"]'));
  });

  it('has no axe violations', async () => {
    const { host } = await mount(tourEl());
    expect(await axeViolations(host)).toEqual([]);
  });
});

describe('TourRunner', () => {
  /** @param {any} extra */
  const runner = (extra) => {
    const registry = createTourRegistry();
    registry.register(fixtureTour);
    return (
      <>
        <Page />
        <TourRunner registry={registry} tourId="fixture.tour" root={document.body} {...extra} />
      </>
    );
  };

  it('starts on first run, records the result and does not run again', async () => {
    const settings = createTourSettings();
    const first = await mount(runner({ settings }));
    expect(dialog()).toBeTruthy();
    await key(/** @type {Element} */ (dialog()), 'Escape');
    expect(settings.getState().completed['fixture.tour']).toBe('dismissed');
    expect(dialog()).toBeNull();
    cleanups.pop()?.();
    first.host.remove();
    await mount(runner({ settings }));
    expect(dialog()).toBeNull();
  });

  it('stays off when the admin or user switch is off', async () => {
    await mount(runner({ settings: createTourSettings({ initial: { adminEnabled: false } }) }));
    expect(dialog()).toBeNull();
    cleanups.pop()?.();
    await mount(runner({ settings: createTourSettings({ initial: { userDisabled: true } }) }));
    expect(dialog()).toBeNull();
  });

  it('records and reports the end once', async () => {
    const settings = createTourSettings();
    const mark = vi.spyOn(settings, 'mark');
    const onEnd = vi.fn();
    await mount(runner({ settings, onEnd }));
    await key(/** @type {Element} */ (dialog()), 'Escape');
    await key(document.body, 'Escape');
    expect(mark).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('an unknown tour renders nothing', async () => {
    await mount(runner({ settings: createTourSettings(), tourId: 'nope.tour' }));
    expect(dialog()).toBeNull();
  });
});
