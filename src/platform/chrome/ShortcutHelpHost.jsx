import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { SHORTCUT_HELP_ACTION } from '@/platform/keymap/core-shortcuts.js';
import { useShortcut } from '@/platform/keymap/react.jsx';

const ShortcutHelp = lazy(() => import('./ShortcutHelp.jsx'));

/**
 * Owns the open state, the `?` binding and the "Show keyboard shortcuts" command. The dialog stays out of the
 * first-load bundle and is fetched on first use.
 * @param {{ commands: import('@/platform/command/registry.js').CommandRegistry,
 *   describe?: (id: string) => import('./shortcut-help-model.js').ActionInfo | undefined, namespaces?: () => string[] }} props
 */
export function ShortcutHelpHost({ commands, describe, namespaces }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const show = useCallback(() => {
    setMounted(true);
    setOpen(true);
  }, []);
  useShortcut(SHORTCUT_HELP_ACTION, () => (show(), true));
  useEffect(
    () =>
      commands.register({
        id: 'shortcut-help',
        items: (_query, { t }) => [
          {
            id: SHORTCUT_HELP_ACTION,
            title: t('shell.shortcut.help.label'),
            section: 'actions',
            kind: 'action',
            shortcut: SHORTCUT_HELP_ACTION,
            // The menu returns focus to the page when it closes; the dialog opens after that.
            perform: (_ctx, { close }) => (close(), void setTimeout(show, 0)),
          },
        ],
      }),
    [commands, show],
  );
  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <ShortcutHelp
        isOpen={open}
        onOpenChange={setOpen}
        describe={describe}
        namespaces={namespaces?.() ?? []}
      />
    </Suspense>
  );
}
