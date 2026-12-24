// @vitest-environment jsdom
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, press } from '../../test/overlay.testkit.jsx';
import { mountKit } from '../../test/mount.testkit.jsx';
import { FilterChips } from './index.jsx';

const F = [
  { id: 'a', fieldLabel: 'Status', opLabel: 'is', valueLabel: 'Open, Done' },
  { id: 'b', fieldLabel: 'Assignee', opLabel: 'is not', valueLabel: 'Ada' },
  { id: 'c', fieldLabel: 'Label', opLabel: 'is', valueLabel: 'Bug' },
];

function Harness() {
  const [fs, setFs] = useState(F);
  return <FilterChips filters={fs} onRemove={(id) => setFs(fs.filter((f) => f.id !== id))} />;
}

describe('FilterChips', () => {
  it('renders nothing without filters and a named list otherwise', async () => {
    expect((await mountKit(<FilterChips filters={[]} onRemove={() => {}} />)).innerHTML).toBe('');
    const host = await mountKit(<FilterChips filters={F} onRemove={() => {}} />);
    expect(host.querySelector('ul')?.getAttribute('aria-label')).toBe('Active filters');
    expect(host.querySelectorAll('li').length).toBe(3);
    expect(host.textContent).toContain('Status is Open, Done');
  });

  it('removes through the button and the keyboard, naming the filter', async () => {
    const onRemove = vi.fn();
    const host = await mountKit(<FilterChips filters={F} onRemove={onRemove} />);
    const x = /** @type {HTMLElement} */ (host.querySelector('.dq-chip__x'));
    expect(x.getAttribute('aria-label')).toBe('Remove Status is Open, Done');
    click(x);
    focus(x);
    press('Delete', x);
    press('Backspace', x);
    expect(onRemove).toHaveBeenCalledWith('a');
    expect(onRemove.mock.calls.length).toBe(3);
  });

  it('moves focus to the chip that took the removed one place', async () => {
    const host = await mountKit(<Harness />);
    const xs = () => [...host.querySelectorAll('.dq-chip__x')];
    focus(/** @type {HTMLElement} */ (xs()[1]));
    press('Delete', xs()[1]);
    expect(xs().length).toBe(2);
    expect(document.activeElement).toBe(xs()[1]);
    press('Delete', xs()[1]);
    expect(document.activeElement).toBe(xs()[0]);
  });

  it('shows Clear all from two filters up and calls onClear', async () => {
    const onClear = vi.fn();
    const one = await mountKit(
      <FilterChips filters={[F[0]]} onRemove={() => {}} onClear={onClear} />,
    );
    expect(one.textContent).not.toContain('Clear all');
    const host = await mountKit(<FilterChips filters={F} onRemove={() => {}} onClear={onClear} />);
    const b = /** @type {HTMLElement} */ (
      [...host.querySelectorAll('button')].find((e) => e.textContent === 'Clear all')
    );
    click(b);
    focus(b);
    press('Enter', b);
    expect(onClear).toHaveBeenCalled();
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<FilterChips filters={F} onRemove={() => {}} onClear={() => {}} />);
    expect(await axeViolations(host)).toEqual([]);
  });

  it('restores focus to focusFallback (id or ref) when the last chip goes', async () => {
    /** @param {any} fb */
    const App = (fb) => {
      const [fs, setFs] = useState([F[0]]);
      return (
        <>
          <button type="button" id="fb">
            Add filter
          </button>
          <FilterChips filters={fs} onRemove={() => setFs([])} {...fb} />
        </>
      );
    };
    const host = await mountKit(<App focusFallback="fb" />);
    const x = /** @type {HTMLElement} */ (host.querySelector('.dq-chip__x'));
    focus(x);
    press('Delete', x);
    expect(document.activeElement?.id).toBe('fb');
    const ref = { current: /** @type {HTMLElement | null} */ (null) };
    const host2 = await mountKit(
      <>
        <button
          type="button"
          ref={(e) => {
            ref.current = e;
          }}
        >
          Other
        </button>
        <App focusFallback={ref} />
      </>,
    );
    const x2 = /** @type {HTMLElement} */ (host2.querySelectorAll('.dq-chip__x')[0]);
    focus(x2);
    press('Delete', x2);
    expect(document.activeElement).toBe(ref.current);
  });

  it('restores focus after Clear all, and exposes list roles', async () => {
    const App = () => {
      const [fs, setFs] = useState(F);
      return (
        <>
          <button type="button" id="fb2">
            Add filter
          </button>
          <FilterChips
            filters={fs}
            onRemove={() => {}}
            onClear={() => setFs([])}
            focusFallback="fb2"
          />
        </>
      );
    };
    const host = await mountKit(<App />);
    expect(host.querySelector('ul')?.getAttribute('role')).toBe('list');
    expect(host.querySelector('li')?.getAttribute('role')).toBe('listitem');
    const b = /** @type {HTMLElement} */ (
      [...host.querySelectorAll('button')].find((e) => e.textContent === 'Clear all')
    );
    focus(b);
    click(b);
    expect(document.activeElement?.id).toBe('fb2');
  });
});
