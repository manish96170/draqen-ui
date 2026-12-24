// The command menu (F26 9.9), loaded on demand. React Aria Autocomplete + ListBox give the combobox/listbox
// semantics, virtual focus and Enter-to-run; the overlay renders into the app's layer root, inside the shadow
// root, so focus never leaves it.
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';
import { Autocomplete, Dialog, Modal, ModalOverlay, VisuallyHidden } from 'react-aria-components';
import { useNamespaces, useT } from '@/platform/i18n/react.js';
import commandCss from './command.css?dq';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { useKeyScope } from '@/platform/keymap/react.jsx';
import { queryCommands } from './query.js';
import { activeContext } from '../command-context/context.js';
import { ContextPill } from '../command-context/pill.jsx';
import { CommandList, CommandSearch } from './CommandList.jsx';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';

// Overlay position is inline: our CSS never sets position/top/left (React Aria owns placement).
/** @type {import('react').CSSProperties} */
const overlayStyle = { position: 'fixed', inset: 0 };

/** Runs the query for the open menu; a slow source's results replace the quick ones when they arrive.
 * @param {import('./registry.js').CommandRegistry} registry @param {boolean} isOpen @param {string} input @param {string | undefined} route*/
function useResults(registry, isOpen, input, route) {
  const context = useSyncExternalStore(registry.onContextChange, () => activeContext(registry));
  const t = useT();
  const session = useSelector(selectSession);
  const { permissions, entitlements } = session ?? {};
  const ctx = useMemo(
    () => ({
      t,
      route,
      can: (/** @type {string} */ atom) => permissions?.includes(atom) === true,
      entitled: (/** @type {string} */ e) => entitlements?.includes(e) === true,
    }),
    [t, route, permissions, entitlements],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: context re-runs the query when the command context changes
  const result = useMemo(
    () => (isOpen ? queryCommands(registry, input, ctx) : { items: [], later: null }),
    [isOpen, registry, input, ctx, context],
  );
  const [late, setLate] = useState(
    /** @type {{ result: unknown, items: import('./registry.js').Ranked[] } | null} */ (null),
  );
  useEffect(() => {
    let live = true;
    result.later?.then(
      (items) => live && setLate({ result, items }),
      (error) => globalThis.reportError?.(error),
    );
    return () => void (live = false);
  }, [result]);
  return { ctx, context, items: late?.result === result ? late.items : result.items };
}

/** Closes the menu and performs the command; a failing command is reported, not swallowed.
 * @param {import('./registry.js').CommandContext} ctx @param {(open: boolean) => void} onOpenChange */
function useRunner(ctx, onOpenChange) {
  return (/** @type {import('./registry.js').Ranked} */ c) => {
    const close = () => onOpenChange(false);
    Promise.resolve()
      .then(() => c.perform(ctx, { close }))
      .catch((error) => globalThis.reportError?.(error));
    close();
  };
}

/**
 * @param {{ isOpen: boolean, onOpenChange: (open: boolean) => void,
 *   registry: import('./registry.js').CommandRegistry, route?: string, namespaces?: string[] }} props
 */
export default function CommandMenu({ isOpen, onOpenChange, registry, route, namespaces = [] }) {
  const t = useT();
  const [input, setInput] = useState('');
  useInstallStyles('command', commandCss);
  // Command and nav labels live in the namespaces of their features, which are otherwise loaded on route entry.
  useNamespaces(isOpen ? namespaces : []);
  useKeyScope('dialog', { active: isOpen });
  useEffect(() => {
    if (!isOpen) setInput('');
  }, [isOpen]);
  const pillId = `${useId()}-pill`;
  const { ctx, context, items } = useResults(registry, isOpen, input, route);

  const run = useRunner(ctx, onOpenChange);

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="dq-command-overlay"
      style={overlayStyle}
    >
      <Modal className="dq-command-modal">
        <Dialog
          className="dq-command"
          aria-label={t('shell.command.menu.title')}
          aria-describedby={context ? pillId : undefined}
        >
          {context ? <ContextPill context={context} id={pillId} /> : null}
          <Autocomplete inputValue={input} onInputChange={setInput}>
            <CommandSearch />
            <CommandList items={items} onRun={run} />
          </Autocomplete>
          <VisuallyHidden>
            <div role="status">{t('shell.command.results.count', { count: items.length })}</div>
          </VisuallyHidden>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
