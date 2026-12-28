// Mounts the TOUR-core engine against a fixture page in a shadow root (default) or the light DOM (?mount=light).
// The fixture tour is test data; the real steps are TOUR-pilot.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createGlobLoader } from '@/platform/i18n/loader.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createI18n } from '@/platform/i18n/runtime.js';
import { StylesContext } from '@/platform/shell/styles-context.js';
import { installStyles } from '@/platform/shell/styles.js';
import tokensCss from '@/platform/theme/tokens.css?dq';
import { fixtureStrings, fixtureTour } from '@/platform/tour/fixtures.js';
import { createTourRegistry } from '@/platform/tour/tour-registry.js';
import { createTourSettings } from '@/platform/tour/tour-settings.js';
import { TourRunner } from '@/platform/tour/TourRunner.jsx';

const params = new URLSearchParams(location.search);
const light = params.get('mount') === 'light';
const rtl = params.get('dir') === 'rtl';
const slot = /** @type {HTMLElement} */ (document.getElementById('slot'));
const mountPoint = document.createElement('div');
mountPoint.className = 'dq-root';
mountPoint.setAttribute('data-theme', 'light');
mountPoint.dir = rtl ? 'rtl' : 'ltr';
const shadow = light ? null : slot.attachShadow({ mode: 'open' });
(shadow ?? slot).append(mountPoint);
const root = shadow ?? mountPoint;
const mount = light ? 'light' : 'shadow';

const glob = createGlobLoader();
const i18n = createI18n({
  locale: rtl ? 'ar' : 'en',
  dev: false,
  loaders: async (lang, ns) => {
    const cat = await glob(lang, ns);
    const own = /** @type {any} */ (cat)?.default ?? cat;
    return ns === 'tour' && own ? { ...own, ...fixtureStrings } : own;
  },
});
await i18n.load(['tour']);
/** @type {import('@/platform/shell/styles-context.js').StyleInstaller} */
const install = (id, variants) => installStyles({ target: root, id, variants, mount });
install('tokens', tokensCss);

const registry = createTourRegistry();
registry.register(fixtureTour);
const settings = createTourSettings({
  initial: {
    adminEnabled: params.get('admin') !== 'off',
    userDisabled: params.get('user') === 'off',
  },
});

function Demo() {
  return (
    <StylesContext.Provider value={install}>
      <I18nProvider i18n={i18n}>
        <section
          aria-label="Fixture"
          style={{ padding: 24, display: 'flex', gap: 48, background: 'var(--dq-bg-app)' }}
        >
          <button type="button" data-tour-id="fixture.page.first">
            First target
          </button>
          <button type="button" data-tour-id="fixture.page.second">
            Second target
          </button>
          <button type="button" data-tour-id="fixture.page.third">
            Third target
          </button>
          <button type="button" data-testid="host-restart">
            Restart
          </button>
        </section>
        <TourRunner
          registry={registry}
          tourId="fixture.tour"
          root={root}
          settings={settings}
          explicit={params.get('explicit') === '1'}
        />
      </I18nProvider>
    </StylesContext.Provider>
  );
}

createRoot(mountPoint).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
document.documentElement.dataset.ready = '1';
