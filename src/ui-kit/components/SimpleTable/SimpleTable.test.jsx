// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { focus, press } from '../../test/overlay.testkit.jsx';
import { SimpleTable } from './index.jsx';

const cols = [
  { id: 'name', header: 'Name' },
  { id: 'n', header: 'Count', align: /** @type {'end'} */ ('end') },
];
const rows = [
  { id: '1', name: 'Alpha', n: 4 },
  { id: '2', name: 'Beta', n: 12 },
];

describe('SimpleTable', () => {
  it('renders a native table with column headers', async () => {
    const host = await mountKit(<SimpleTable label="Demo" columns={cols} rows={rows} />);
    expect(host.querySelectorAll('th[scope="col"]')).toHaveLength(2);
    expect(host.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(host.querySelector('tbody tr')?.getAttribute('tabindex')).toBeNull();
  });

  it('activates rows with Enter and Space, marks the selected row', async () => {
    const onRowClick = vi.fn();
    const host = await mountKit(
      <SimpleTable
        label="Demo"
        columns={cols}
        rows={rows}
        onRowClick={onRowClick}
        selectedId="2"
      />,
    );
    const tr = /** @type {HTMLElement} */ (host.querySelector('tbody tr'));
    focus(tr);
    press('Enter');
    press(' ');
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(host.querySelectorAll('tbody tr')[1].getAttribute('aria-current')).toBe('true');
  });

  it('shows empty and loading states', async () => {
    const e = await mountKit(<SimpleTable label="Demo" columns={cols} rows={[]} />);
    expect(e.textContent).toContain('No rows');
    const l = await mountKit(<SimpleTable label="Demo" columns={cols} rows={[]} loading />);
    expect(l.querySelector('table')?.getAttribute('aria-busy')).toBe('true');
  });

  it('has no axe violations', async () => {
    const host = await mountKit(
      <SimpleTable label="Demo" columns={cols} rows={rows} onRowClick={() => {}} selectedId="1" />,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});
