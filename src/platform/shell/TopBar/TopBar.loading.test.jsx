import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ phase: 'loading' }));
vi.mock('@/platform/router/react.jsx', () => ({ useRoute: () => ({ title: 'Title' }) }));
vi.mock('@/platform/i18n/react.js', () => ({ useT: () => (/** @type {string} */ key) => key }));
vi.mock('../history-context.jsx', () => ({
  useHistoryStatus: () =>
    state.phase === 'ready' ? {} : state.phase === 'error' ? null : undefined,
}));
vi.mock('../NavHistory/NavHistory.jsx', () => ({ default: () => <div data-dq-nav-history="" /> }));
import { TopBar } from './TopBar.jsx';

it('reserves inert history space until controls load without remounting the title', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const render = () =>
    root.render(<TopBar navId="nav" navOpen={false} onToggleNav={() => {}} onSkip={() => {}} />);
  await act(async () => render());
  const title = host.querySelector('.dq-topbar-title');
  const placeholder = host.querySelector('.dq-history-wait');
  expect(placeholder?.getAttribute('aria-hidden')).toBe('true');
  expect(placeholder?.querySelector('button, a, input, [tabindex]')).toBeNull();
  state.phase = 'error';
  await act(async () => render());
  expect(host.querySelector('.dq-history-wait')?.hasAttribute('data-error')).toBe(true);
  state.phase = 'ready';
  await act(async () => render());
  await vi.waitFor(() => expect(host.querySelector('[data-dq-nav-history]')).not.toBeNull());
  expect(host.querySelector('.dq-topbar-title')).toBe(title);
  expect(host.querySelector('.dq-history-wait')).toBeNull();
  await act(async () => root.unmount());
  host.remove();
});
