// @vitest-environment jsdom
// React Aria's shadow-DOM switch is process-global, so this runs in its own file (own module graph).
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { enableRacShadowDOM } from '../rac-shadow.js';
import { key, mountBar, settle } from './NavHistory.testkit.jsx';

enableRacShadowDOM();
afterEach(() => document.body.replaceChildren());

describe('NavHistory in a shadow root', () => {
  it('opens its popover inside the shadow layer root and closes on Escape with focus restored', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const shadow = host.attachShadow({ mode: 'open' });
    const { router, layer, raf } = await mountBar({ into: /** @type {any} */ (shadow) });
    await act(() => router.navigate('/issues/DQ-1'));
    await settle();
    const clock = /** @type {HTMLButtonElement} */ (
      shadow.querySelector('button[aria-label="Recently viewed"]')
    );
    clock.focus();
    await key(clock, 'Enter');
    await settle();
    expect(layer.querySelector('[role=dialog]')).not.toBeNull();
    expect(document.body.querySelector('[role=dialog]')).toBeNull();
    await key(/** @type {Element} */ (shadow.activeElement), 'Escape');
    await raf();
    expect(shadow.activeElement).toBe(clock);
  });
});
