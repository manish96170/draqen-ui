// <draqen-app> (F26 9.2). This module must not import React: the entry stays tiny and the app
// (React, React Aria, shell, CSS) loads on first connect through import('../app/boot.jsx').
import { claimPageMode, normalizeMode, releasePageMode, resolveMountMode } from './mount-mode.js';

export const TAG_NAME = 'draqen-app';

/**
 * @typedef {{ update(props: { mode: string, debug: boolean }): void, unmount(): void }} AppHandle
 * @typedef {{ mount: 'shadow'|'light', rootEl: HTMLElement, handle: AppHandle | null, stopped: boolean }} Session
 */

const div = (/** @type {Document} */ doc, /** @type {string} */ cls) => {
  const el = doc.createElement('div');
  el.className = cls;
  return el;
};

export class DraqenApp extends HTMLElement {
  static observedAttributes = ['mode', 'embedded', 'debug', 'theme'];

  /** @type {Session | null} */ #session = null;
  #generation = 0;

  get embedded() {
    return this.hasAttribute('embedded');
  }
  set embedded(v) {
    this.toggleAttribute('embedded', Boolean(v));
  }
  get mode() {
    return normalizeMode(this.getAttribute('mode'), this.embedded);
  }
  set mode(v) {
    this.setAttribute('mode', v);
  }
  /** The mount mode in use, or null while not mounted. */
  get mountMode() {
    return this.#session?.mount ?? null;
  }

  connectedCallback() {
    this.#generation += 1;
    if (!this.#session) this.#start();
  }

  disconnectedCallback() {
    const generation = (this.#generation += 1);
    // A move within the document (disconnect + connect in one task) must not unmount.
    queueMicrotask(() => {
      if (generation === this.#generation && !this.isConnected) this.#stop();
    });
  }

  attributeChangedCallback() {
    this.#session?.handle?.update(this.#props());
  }

  #props() {
    return { mode: this.mode, debug: this.hasAttribute('debug') };
  }

  #start() {
    const wanted = resolveMountMode({
      embedded: this.embedded,
      mode: this.getAttribute('mode'),
      mount: this.getAttribute('mount'),
      canShadow: typeof this.attachShadow === 'function',
    });
    const mount = claimPageMode(this.shadowRoot ? 'shadow' : wanted);
    const doc = this.ownerDocument;
    const root =
      mount === 'shadow' ? (this.shadowRoot ?? this.attachShadow({ mode: 'open' })) : this;
    const rootEl = div(doc, 'dq-root');
    const appEl = rootEl.appendChild(div(doc, 'dq-app-mount'));
    const layerEl = rootEl.appendChild(div(doc, 'dq-layer-root'));
    layerEl.setAttribute('data-dq-layer-root', '');
    rootEl.setAttribute('data-dq-mount', mount);
    root.append(rootEl);
    /** @type {Session} */
    const session = { mount, rootEl, handle: null, stopped: false };
    this.#session = session;
    import('../app/boot.jsx')
      .then(({ boot }) => {
        if (session.stopped) return;
        const styleTarget = mount === 'shadow' ? /** @type {ShadowRoot} */ (root) : rootEl;
        session.handle = boot({ appEl, layerEl, styleTarget, mount, props: this.#props() });
      })
      .catch((error) => this.#fail(error));
  }

  #stop() {
    const session = this.#session;
    if (!session) return;
    session.stopped = true;
    session.handle?.unmount();
    session.rootEl.remove();
    this.#session = null;
    releasePageMode();
  }

  /** @param {unknown} error */
  #fail(error) {
    const message = error instanceof Error ? error.message : String(error);
    this.dispatchEvent(
      new CustomEvent('draqen:error', {
        bubbles: true,
        composed: true,
        detail: { code: 'boot_failed', message, fatal: true },
      }),
    );
  }
}
