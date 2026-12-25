import { lazy, Suspense, useEffect, useState } from 'react';
import { COMMAND_MENU_ACTION } from '@/platform/keymap/core-shortcuts.js';
import { useShortcut } from '@/platform/keymap/react.jsx';
import { useRoute } from '@/platform/router/react.jsx';
import { openers } from './open-signal.js';

const loadMenu = () => import('./CommandMenu.jsx');
const CommandMenu = lazy(loadMenu);

/** Fetch the menu chunk once the page is idle, so the first open does not wait for the network. */
const whenIdle = (/** @type {() => void} */ fn) =>
  typeof requestIdleCallback === 'function' ? requestIdleCallback(fn) : setTimeout(fn, 200);

/**
 * Owns the open state and the `Mod+K` binding. The menu itself stays out of the first-load bundle; once it
 * has been opened it stays mounted (closed) so reopening is immediate.
 * @param {{ registry: import('./registry.js').CommandRegistry, namespaces?: () => string[] }} props
 */
export function CommandMenuHost({ registry, namespaces }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { path } = useRoute();
  useEffect(() => void whenIdle(() => void loadMenu().catch(() => {})), []);
  useEffect(() => {
    openers.set(registry, () => (setMounted(true), setOpen(true)));
    return () => void openers.delete(registry);
  }, [registry]);
  useShortcut(COMMAND_MENU_ACTION, () => {
    setMounted(true);
    setOpen((o) => !o);
    return true;
  });
  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <CommandMenu
        isOpen={open}
        onOpenChange={setOpen}
        registry={registry}
        route={path}
        namespaces={namespaces?.() ?? []}
      />
    </Suspense>
  );
}
