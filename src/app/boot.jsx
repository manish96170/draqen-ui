// Lazy boot chunk (F26 9.2.4): everything that needs React lives behind this module.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { enableRacShadowDOM } from '@/platform/shell/rac-shadow.js';
import { installStyles } from '@/platform/shell/styles.js';
import { bindTheme, normalizeDensity } from '@/platform/theme/theme.js';
import { applyTextScale, getTextScale } from '@/platform/theme/text-scale.js';
import errorsCss from '@/platform/errors/errors.css?dq';
import hostCss from '@/platform/shell/host.css?dq';
import shellCss from '@/platform/shell/shell.css?dq';
import tokensCss from '@/platform/theme/tokens.css?dq';
import gateCss from '@/features/auth/gate/gate.css?dq';
import { Tree } from './boot-tree.jsx';
import { createAppServices } from './boot-input.js';
import { emit, startI18n } from './boot-services.js';

/**
 * @typedef {{ mode: string, debug: boolean, theme: string | null, density: string | null,
 *   route?: string | null, basePath?: string | null, telemetry?: string | null }} AppProps
 * @typedef {{ rootEl: HTMLElement, appEl: HTMLElement, layerEl: HTMLElement,
 *   getTokenProvider?: () => import('@/platform/host/host-token.js').TokenProvider | null | undefined,
 *   styleTarget: ShadowRoot | HTMLElement, mount: 'shadow' | 'light', props: AppProps,
 *   nonce?: string }} BootContext
 * @typedef {{ update(props: AppProps): void, refreshAuth(): void, setRoute(route: string | null): void,
 *   navigate(to: string, opts?: { replace?: boolean }): Promise<boolean>, readonly route: string,
 *   unmount(): void }} BootHandle
 */

/** Cleanups run newest first and every one runs even when one throws; the first error is rethrown. */
function createDisposers() {
  /** @type {(() => void)[]} */
  const fns = [];
  let done = false;
  return {
    add: (/** @type {() => void} */ fn) => void fns.push(fn),
    get done() {
      return done;
    },
    run() {
      if (done) return;
      done = true;
      /** @type {unknown[]} */
      const errors = [];
      for (const fn of fns.splice(0).reverse()) {
        try {
          fn();
        } catch (error) {
          errors.push(error);
        }
      }
      if (errors.length) throw errors[0];
    },
  };
}

/** @param {BootContext} ctx @param {ReturnType<typeof createDisposers>} d @returns the theme binding and the stylesheet installer */
function installChrome({ rootEl, styleTarget, mount, props, nonce = '' }, d) {
  if (mount === 'shadow') enableRacShadowDOM();
  const style = (/** @type {string} */ id, /** @type {any} */ variants) =>
    installStyles({ target: styleTarget, id, variants, mount, nonce });
  const sheets = {
    tokens: tokensCss,
    shell: shellCss,
    errors: errorsCss,
    host: hostCss,
    auth: gateCss,
  };
  for (const [id, css] of Object.entries(sheets)) d.add(style(id, css));
  const theme = bindTheme(rootEl, props.theme);
  d.add(theme.dispose);
  applyTextScale(rootEl, getTextScale());
  return { theme, style };
}

/** @param {BootContext} ctx @returns {BootHandle} */
export function boot(ctx) {
  const d = createDisposers();
  try {
    return start(ctx, d);
  } catch (error) {
    // A failed boot must not leave styles, listeners or a React root behind.
    try {
      d.run();
    } catch {
      /* the original error is the one to report */
    }
    throw error;
  }
}

/** What the prefs services need from the boot: the theme binding, the host attributes and the re-apply hook. @param {{ set(t: string | null): void }} theme @param {() => AppProps} props */
const prefsChrome = (theme, props) => ({
  theme,
  host: () => ({ theme: props().theme, density: props().density }),
  hooks: { apply: /** @type {(() => void) | null} */ (null) },
});

/** Telemetry (host opt-in) and the debug HUD live in one lazy chunk; a failure there never reaches the app. @param {BootContext} ctx @param {any} services @param {ReturnType<typeof createDisposers>} d */
function startObservabilityLazily(ctx, services, d) {
  if (ctx.props.debug || ctx.props.telemetry != null)
    import('@/platform/telemetry/start.js')
      .then((m) => m.startObservability(ctx, services, d.add, () => d.done))
      .catch(() => {});
}

/** Renders the providers once i18n and the gate strings exist; later calls re-render with new props. @param {BootContext} ctx @param {ReturnType<typeof createDisposers>} d */
function createView(ctx, d) {
  const { rootEl, appEl } = ctx;
  const { theme, style } = installChrome(ctx, d);
  const root = createRoot(appEl);
  d.add(() => root.unmount());
  const services = createAppServices(rootEl, ctx.props, d.add, ctx.getTokenProvider);
  const { router, auth } = services;
  startObservabilityLazily(ctx, services, d);
  /** @type {import('@/platform/i18n/runtime.js').I18n | null} */
  let i18n = null;
  let current = ctx.props;
  const chrome = prefsChrome(theme, () => current);
  /** @param {AppProps} p */
  const render = (p) => {
    current = p;
    theme.set(p.theme);
    rootEl.setAttribute('data-density', normalizeDensity(p.density));
    chrome.hooks.apply?.();
    if (d.done || !i18n) return;
    root.render(
      <StrictMode>
        <Tree
          p={p}
          ctx={ctx}
          services={services}
          i18n={i18n}
          installStyle={style}
          chrome={chrome}
        />
      </StrictMode>,
    );
  };
  /** Without i18n there is no shell: show a plain message instead of a blank element. */
  const fail = () =>
    void (
      d.done ||
      root.render(<p role="alert">Draqen could not start. Reload the page to try again.</p>)
    );
  return {
    router,
    auth,
    render,
    fail,
    ready(/** @type {import('@/platform/i18n/runtime.js').I18n} */ runtime) {
      const show = () => void ((i18n = runtime), render(current));
      void runtime.load(['auth']).then(show, show);
    },
  };
}

/** @param {BootContext} ctx @param {ReturnType<typeof createDisposers>} d @returns {BootHandle} */
function start(ctx, d) {
  const { rootEl } = ctx;
  const { router, auth, render, ready, fail } = createView(ctx, d);
  render(ctx.props);
  // The first render waits for the i18n chunk and the boot namespaces (i18n-keys.md section 9).
  startI18n(rootEl, d.add, () => d.done).then(
    (runtime) => void (runtime && ready(runtime)),
    (error) => {
      emit(rootEl, 'draqen:error', { code: 'i18n_failed', fatal: true, message: String(error) });
      fail();
    },
  );
  return {
    update: (p) => void (!d.done && (router.setBasePath(p.basePath ?? ''), render(p))),
    refreshAuth: () => void (!d.done && auth.start()),
    setRoute: (route) => void (!d.done && route && router.setHost(route)),
    navigate: (to, opts) => router.navigate(to, opts),
    get route() {
      const { path, search, hash } = router.getState();
      return path + search + hash;
    },
    unmount: () => d.run(),
  };
}
