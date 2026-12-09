import fs from 'node:fs';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { enableRacShadowDOM, isRacShadowDOMEnabled } from './rac-shadow.js';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

describe('React Aria pins (ADR-016 section 4)', () => {
  it.each(['react-aria-components', 'react-aria', 'react-stately'])(
    '%s is pinned to an exact version',
    (name) => {
      expect(pkg.dependencies[name]).toMatch(/^\d+\.\d+\.\d+$/);
    },
  );
});

describe('rac-shadow wrapper', () => {
  it('private flags path and exports still exist', async () => {
    const flags = await import('react-stately/private/flags/flags');
    expect(typeof flags.enableShadowDOM).toBe('function');
    expect(typeof flags.shadowDOM).toBe('function');
  });

  it('enableRacShadowDOM flips the flag React Aria reads, and is idempotent', () => {
    expect(isRacShadowDOMEnabled()).toBe(false);
    enableRacShadowDOM();
    enableRacShadowDOM();
    expect(isRacShadowDOMEnabled()).toBe(true);
  });

  it('a React Aria Modal renders into the PortalProvider container inside the shadow root', async () => {
    // jsdom has no CSS.escape, which React Aria Modal reads (runAfterKeyboard)
    if (!globalThis.CSS)
      globalThis.CSS = /** @type {any} */ ({ escape: (/** @type {string} */ s) => s });
    enableRacShadowDOM();
    const { Providers } = await import('./Providers.jsx');
    const { createStore } = await import('@/platform/store/create-store.js');
    const { createKeymap } = await import('@/platform/keymap/keymap.js');
    const { Dialog, DialogTrigger, Button, Modal } = await import('react-aria-components');
    const host = document.body.appendChild(document.createElement('div'));
    const shadow = host.attachShadow({ mode: 'open' });
    const app = shadow.appendChild(document.createElement('div'));
    const layer = shadow.appendChild(document.createElement('div'));
    const root = createRoot(app);
    const h = /** @type {any} */ (createElement);
    const tree = h(
      Providers,
      { layerRoot: layer, store: createStore(), keymap: createKeymap(), rootEl: app },
      h(
        DialogTrigger,
        { defaultOpen: true },
        h(Button, null, 'Open'),
        h(Modal, null, h(Dialog, { 'aria-label': 'x' }, 'hi')),
      ),
    );
    /** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
    await act(async () => root.render(tree));
    expect(layer.querySelector('[role="dialog"]')).not.toBeNull();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    await act(async () => root.unmount());
    host.remove();
  });
});
