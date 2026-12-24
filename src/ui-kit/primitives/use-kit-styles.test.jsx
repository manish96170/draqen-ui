// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { StylesContext } from '@/platform/shell/styles-context.js';
import { installStyles } from '@/platform/shell/styles.js';
import { Button } from '../components/Button/index.jsx';
import { Stack } from '../components/Stack/index.jsx';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createKitI18n } from '../test/kit-i18n.js';
import { mountKit } from '../test/mount.testkit.jsx';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;

const sheets = (/** @type {ParentNode} */ root) => [
  ...root.querySelectorAll('style[data-dq-styles]'),
];

describe('useKitStyles in a shadow root (React Aria shadow flag is process-wide, so this uses light variants)', () => {
  it('installs once per component, shares it, and removes it with the last user', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    const mount = document.createElement('div');
    shadow.append(mount);
    const install = (/** @type {string} */ id, /** @type {any} */ v) =>
      installStyles({ target: shadow, id, variants: v, mount: 'light' });
    const i18n = await createKitI18n();
    const root = createRoot(mount);
    const tree = (/** @type {number} */ n) => (
      <StylesContext.Provider value={install}>
        <I18nProvider i18n={i18n}>
          {n > 0 && <Button icon="plus">a</Button>}
          {n > 1 && <Button>b</Button>}
          <Stack>c</Stack>
        </I18nProvider>
      </StylesContext.Provider>
    );
    act(() => root.render(tree(2)));
    const ids = () =>
      sheets(shadow)
        .map((s) => s.getAttribute('data-dq-styles'))
        .sort();
    expect(ids()).toEqual(
      ['kit-button', 'kit-stack', 'kit-icon', 'kit-kbd'].filter((i) => ids().includes(i)).sort(),
    );
    expect(ids().filter((i) => i === 'kit-button')).toHaveLength(1);
    act(() => root.render(tree(1)));
    expect(ids()).toContain('kit-button');
    act(() => root.render(tree(0)));
    expect(ids()).not.toContain('kit-button');
    expect(ids()).toContain('kit-stack');
    act(() => root.unmount());
    expect(sheets(shadow)).toHaveLength(0);
    host.remove();
  });

  it('is a no-op without an installer', async () => {
    const host = await mountKit(<Button>x</Button>);
    expect(sheets(document)).toHaveLength(0);
    expect(host.querySelector('button')).not.toBeNull();
  });
});
