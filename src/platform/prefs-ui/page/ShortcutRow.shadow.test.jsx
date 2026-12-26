import { describe, expect, it, vi } from 'vitest';
import { mountShadow } from '@/ui-kit/test/mount-shadow.testkit.jsx';
import { click, press } from '@/ui-kit/test/overlay.testkit.jsx';
import { ShortcutRow } from './ShortcutRow.jsx';

describe('shortcut row in a shadow root', () => {
  it('activates recording from a keyboard without document lookups', async () => {
    const start = vi.fn();
    const root = await mountShadow(
      <ShortcutRow
        action={{ id: 'a', keys: ['Mod+k'] }}
        label="A"
        keys={['Mod+k']}
        locked={false}
        recording=""
        start={start}
        reset={() => {}}
      />,
    );
    const button = /** @type {HTMLButtonElement} */ (root.querySelector('button'));
    button.focus();
    press('Enter', button, { composed: true });
    // jsdom does not synthesize the native button click after Enter.
    click(button);
    expect(start).toHaveBeenCalledWith('a', button);
  });
});
