import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, open, opened } from './menus.testkit.jsx';

afterEach(() => document.body.replaceChildren());

describe('help menu (F26-U53)', () => {
  it('with no help link set the button opens the shortcut dialog directly', async () => {
    opened.count = 0;
    const { container } = await mount();
    const button = /** @type {HTMLElement} */ (
      container.querySelector('[data-dq-menu=help] button')
    );
    expect(button.getAttribute('aria-label')).toBe('Help');
    expect(button.getAttribute('aria-haspopup')).toBeNull();
    await act(async () => button.click());
    await vi.waitFor(() => expect(opened.count).toBe(1));
    expect(document.querySelector('[role=menu]')).toBeNull();
  });

  it('lists Keyboard shortcuts and only the links that are set, as new-tab noopener links', async () => {
    const { container } = await mount(
      {
        settings: {
          'help.docs_url': 'https://docs.example.test/',
          'help.status_url': 'http://nope.test',
        },
      },
      null,
    );
    await open(container, 'help');
    const items = [...document.querySelectorAll('[role=menu] [role=menuitem]')];
    expect(items.map((e) => e.querySelector('.dq-menu-label')?.textContent)).toEqual([
      'Keyboard shortcuts',
      'Docs',
    ]);
    expect(items[0].querySelector('kbd')?.textContent).toBe('?');
    const docs = /** @type {HTMLAnchorElement} */ (items[1]);
    expect(docs.getAttribute('href')).toBe('https://docs.example.test/');
    expect(docs.getAttribute('target')).toBe('_blank');
    expect(docs.getAttribute('rel')).toBe('noopener noreferrer');
    expect(docs.getAttribute('aria-label')).toBe('Docs, opens in a new tab');
  });

  it('Keyboard shortcuts in the menu opens the dialog; a host features.help overrides the workspace value', async () => {
    opened.count = 0;
    const { container } = await mount(
      { settings: { 'help.docs_url': 'https://ws.test/' } },
      { help: { docs_url: 'https://host.test/' }, downloadApp: 'https://apps.test/' },
    );
    await open(container, 'help');
    const items = [...document.querySelectorAll('[role=menu] [role=menuitem]')];
    expect(items.map((e) => e.getAttribute('href'))).toEqual([
      null,
      'https://apps.test/',
      'https://host.test/',
    ]);
    await act(async () => /** @type {HTMLElement} */ (items[0]).click());
    await vi.waitFor(() => expect(opened.count).toBe(1));
  });

  it('is absent for a customer unless the host sets features.help.customers', async () => {
    const off = await mount({ memberType: 'customer' });
    expect(off.container.querySelector('[data-dq-menu=help] button')).toBeNull();
    await act(async () => off.root.unmount());
    document.body.replaceChildren();
    const on = await mount({ memberType: 'customer' }, { help: { customers: true } });
    expect(on.container.querySelector('[data-dq-menu=help] button')).not.toBeNull();
  });
});
