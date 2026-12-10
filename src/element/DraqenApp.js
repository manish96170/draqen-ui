// <draqen-app> (F26 9.2). This module must not import React: the entry stays tiny and the app
// (React, React Aria, shell, CSS) loads on first connect through import('../app/boot.jsx').
import { claimPageMode, normalizeMode, releasePageMode, resolveMountMode } from './mount-mode.js';

export const TAG_NAME = 'draqen-app';

/**
 * @typedef {{ mode: string, debug: boolean, theme: string | null, density: string | null,
 *   route: string | null, basePath: string | null, telemetry: string | null }} AppProps
 * @typedef {{ update(props: AppProps): void, refreshAuth(): void, setRoute(route: string | null): void,
 *   navigate(to: string, opts?: { replace?: boolean }): Promise<boolean>, readonly route: string,
 *   unmount(): void }} AppHandle
 * @typedef {{ mount: 'shadow'|'light', rootEl: HTMLElement, handle: AppHandle | null, stopped: boolean }} Session
 */

const div = (/** @type {Document} */ doc, /** @type {string} */ cls) => {
  const el = doc.createElement('div');
  el.className = cls;
  return el;
};

export class DraqenApp extends HTMLElement {
  static observedAttributes = [
    'mode',
    'embedded',
    'debug',
    'theme',
    'density',
    'route',
    'base-path',
  ];

  /** @type {Session | null} */ #session = null;
  #generation = 0;
  /** @type {import('../platform/host/host-token.js').TokenProvider | null} */ #tokenProvider =
    null;

  /** Host token provider (F26 9.2.8): `({ forceRefresh }) => Promise<string | { token, expiresAt }>`. Set before or after connect. */
  get tokenProvider() {
    return this.#tokenProvider;
  }
  set tokenProvider(fn) {
    this.#tokenProvider = typeof fn === 'function' ? fn : null;
    this.#session?.handle?.refreshAuth?.();
  }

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

  attributeChangedCallback(/** @type {string} */ name) {
    const handle = this.#session?.handle;
    if (name === 'route') handle?.setRoute(this.getAttribute('route'));
    else handle?.update(this.#props());
  }

  /** Current route (path plus query, relative to base-path); setting it navigates without emitting. */
  get route() {
    return this.#session?.handle?.route ?? this.getAttribute('route') ?? '';
  }
  set route(v) {
    if (v == null) this.removeAttribute('route');
    else this.setAttribute('route', v);
  }

  /** Internal navigation; emits `draqen:navigate`. @param {string} to @param {{ replace?: boolean }} [opts] */
  navigate(to, opts) {
    return this.#session?.handle?.navigate(to, opts) ?? Promise.resolve(false);
  }

  /** @returns {AppProps} */
  #props() {
    return {
      mode: this.mode,
      debug: this.hasAttribute('debug'),
      theme: this.getAttribute('theme'),
      density: this.getAttribute('density'),
      route: this.getAttribute('route'),
      basePath: this.getAttribute('base-path'),
      telemetry: this.getAttribute('telemetry'),
    };
  }

  /** CSP nonce for injected <style> elements (light mode). The IDL property survives nonce hiding. */
  #nonce() {
    return this.nonce || this.getAttribute('nonce') || '';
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
        session.handle = boot({
          rootEl,
          appEl,
          layerEl,
          styleTarget,
          mount,
          props: this.#props(),
          getTokenProvider: () => this.#tokenProvider,
          nonce: this.#nonce(),
        });
      })
      .catch((error) => this.#fail(error));
  }

  #stop() {
    const session = this.#session;
    if (!session) return;
    session.stopped = true;
    this.#session = null;
    try {
      session.handle?.unmount();
    } catch (error) {
      this.#fail(error, 'unmount_failed', false);
    } finally {
      session.rootEl.remove();
      releasePageMode();
    }
  }

  /** @param {unknown} error @param {string} [code] @param {boolean} [fatal] */
  #fail(error, code = 'boot_failed', fatal = true) {
    const message = error instanceof Error ? error.message : String(error);
    this.dispatchEvent(
      new CustomEvent('draqen:error', {
        bubbles: true,
        composed: true,
        detail: { code, message, fatal },
      }),
    );
  }
}
