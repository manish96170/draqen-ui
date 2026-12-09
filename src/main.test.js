import { describe, expect, it, vi } from 'vitest';
import { DraqenApp, TAG_NAME } from './main.js';

describe('<draqen-app> registration', () => {
  it('registers the custom element', () => {
    expect(customElements.get(TAG_NAME)).toBe(DraqenApp);
  });

  it('gives each instance an open shadow root', () => {
    const el = document.createElement(TAG_NAME);
    expect(el).toBeInstanceOf(DraqenApp);
    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot?.mode).toBe('open');
  });

  it('is idempotent when the entry module is evaluated again', async () => {
    const before = customElements.get(TAG_NAME);
    vi.resetModules();
    await import('./main.js');
    expect(customElements.get(TAG_NAME)).toBe(before);
  });
});
