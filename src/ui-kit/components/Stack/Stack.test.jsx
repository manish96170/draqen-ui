import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Stack } from './index.jsx';

describe('Stack', () => {
  it('sets the layout hooks and passes other props to the root', async () => {
    const host = await mountKit(
      <Stack dir="col" gap="5" align="stretch" justify="between" wrap grow as="section" data-x="1">
        <span>a</span>
      </Stack>,
    );
    const el = /** @type {HTMLElement} */ (host.firstElementChild);
    expect(el.tagName).toBe('SECTION');
    expect(el.dataset).toMatchObject({
      dir: 'col',
      gap: '5',
      align: 'stretch',
      justify: 'between',
      x: '1',
    });
    expect(el.className).toContain('dq-stack--wrap');
    expect(el.className).toContain('dq-stack--grow');
  });

  it('defaults to a centred row', async () => {
    const host = await mountKit(<Stack>x</Stack>);
    expect(/** @type {HTMLElement} */ (host.firstElementChild).dataset).toMatchObject({
      dir: 'row',
      gap: '3',
      align: 'center',
    });
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<Stack>text</Stack>);
    expect(await axeViolations(host)).toEqual([]);
  });
});
