// Lazy boot chunk (F26 9.2.4): everything that needs React lives behind this module.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Providers } from '@/platform/shell/Providers.jsx';
import { Shell } from '@/platform/shell/Shell.jsx';
import { enableRacShadowDOM } from '@/platform/shell/rac-shadow.js';
import { installStyles } from '@/platform/shell/styles.js';
import hostCss from '@/platform/shell/host.css?dq';
import shellCss from '@/platform/shell/shell.css?dq';

/**
 * @typedef {{ mode: string, debug: boolean }} AppProps
 * @typedef {{ appEl: HTMLElement, layerEl: HTMLElement, styleTarget: ShadowRoot | HTMLElement,
 *   mount: 'shadow' | 'light', props: AppProps }} BootContext
 */

/** @param {BootContext} ctx @returns {{ update(props: AppProps): void, unmount(): void }} */
export function boot({ appEl, layerEl, styleTarget, mount, props }) {
  if (mount === 'shadow') enableRacShadowDOM();
  const disposers = [
    installStyles({ target: styleTarget, id: 'shell', variants: shellCss, mount }),
    installStyles({ target: styleTarget, id: 'host', variants: hostCss, mount }),
  ];
  const root = createRoot(appEl);
  /** @param {AppProps} p */
  const render = (p) =>
    root.render(
      <StrictMode>
        <Providers layerRoot={layerEl}>
          <Shell mode={p.mode} mount={mount} debug={p.debug} />
        </Providers>
      </StrictMode>,
    );
  render(props);
  return {
    update: render,
    unmount() {
      root.unmount();
      disposers.forEach((d) => d());
    },
  };
}
