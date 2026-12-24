// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { StatusScreen } from './index.jsx';

describe('StatusScreen', () => {
  it.each([
    ['forbidden', '403', 'You do not have access'],
    ['not_found', '404', 'Page not found'],
    ['banned', null, 'This account is suspended'],
    ['maintenance', null, 'Back soon'],
  ])('%s shows translated defaults', async (kind, code, title) => {
    const host = await mountKit(<StatusScreen kind={/** @type {any} */ (kind)} />);
    expect(host.querySelector('h1')?.textContent).toBe(title);
    expect(host.querySelector('.dq-sscreen__code')?.textContent ?? null).toBe(code);
    expect(host.querySelector('.dq-sscreen__desc')?.textContent).toBeTruthy();
  });

  it('takes overrides, actions and meta, and is not a live region', async () => {
    const host = await mountKit(
      <StatusScreen
        kind="forbidden"
        title="Custom"
        description="Why."
        actions={<a href="/">Home</a>}
        meta="req_1"
      />,
    );
    expect(host.querySelector('h1')?.textContent).toBe('Custom');
    expect(host.querySelector('a')?.textContent).toBe('Home');
    expect(host.textContent).toContain('req_1');
    expect(host.querySelector('[role],[aria-live]')).toBeNull();
  });

  it('has no axe violations', async () => {
    const host = await mountKit(
      <main>
        <StatusScreen kind="maintenance" />
      </main>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});
