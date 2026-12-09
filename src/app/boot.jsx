// Lazy boot chunk (F26 9.2.4): everything that needs React lives behind this module.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Providers } from '@/platform/shell/Providers.jsx';
import { Shell } from '@/platform/shell/Shell.jsx';
import { enableRacShadowDOM } from '@/platform/shell/rac-shadow.js';
import { installStyles } from '@/platform/shell/styles.js';
import { bindTheme, normalizeDensity } from '@/platform/theme/theme.js';
import { applyTextScale, getTextScale } from '@/platform/theme/text-scale.js';
import hostCss from '@/platform/shell/host.css?dq';
import shellCss from '@/platform/shell/shell.css?dq';
import tokensCss from '@/platform/theme/tokens.css?dq';

/**
 * @typedef {{ mode: string, debug: boolean, theme: string | null, density: string | null }} AppProps
 * @typedef {{ rootEl: HTMLElement, appEl: HTMLElement, layerEl: HTMLElement,
 *   styleTarget: ShadowRoot | HTMLElement, mount: 'shadow' | 'light', props: AppProps,
 *   nonce?: string }} BootContext
 */

/** Run every cleanup even when one throws; rethrow the first error afterwards. @param {(() => void)[]} fns */
function runAll(fns) {
  /** @type {unknown[]} */
  const errors = [];
  for (const fn of fns) {
    try {
      fn();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length) throw errors[0];
}

/** @param {BootContext} ctx @returns {{ update(props: AppProps): void, unmount(): void }} */
export function boot({ rootEl, appEl, layerEl, styleTarget, mount, props, nonce = '' }) {
  if (mount === 'shadow') enableRacShadowDOM();
  const style = (/** @type {string} */ id, /** @type {any} */ variants) =>
    installStyles({ target: styleTarget, id, variants, mount, nonce });
  const disposers = [style('tokens', tokensCss), style('shell', shellCss), style('host', hostCss)];
  const theme = bindTheme(rootEl, props.theme);
  disposers.push(theme.dispose);
  applyTextScale(rootEl, getTextScale());
  const root = createRoot(appEl);
  /** @param {AppProps} p */
  const render = (p) => {
    theme.set(p.theme);
    rootEl.setAttribute('data-density', normalizeDensity(p.density));
    root.render(
      <StrictMode>
        <Providers layerRoot={layerEl}>
          <Shell mode={p.mode} mount={mount} debug={p.debug} />
        </Providers>
      </StrictMode>,
    );
  };
  render(props);
  return {
    update: render,
    unmount: () => runAll([() => root.unmount(), ...disposers]),
  };
}
