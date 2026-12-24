// The shortcut help dialog (F26-U07), loaded on demand. React Aria Dialog and Modal give the focus trap, Esc and
// focus return; the overlay renders into the app's layer root, inside the shadow root. The rows come from the
// keymap, so a shortcut a feature adds, a user rebinding or the platform changes what is listed.
import { useId, useMemo } from 'react';
import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { useNamespaces, useT } from '@/platform/i18n/react.js';
import { useKeyScope, useKeymap } from '@/platform/keymap/react.jsx';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import helpCss from './shortcut-help.css?dq';
import { buildShortcutHelp } from './shortcut-help-model.js';

// Overlay position is inline: our CSS never sets position/top/left (React Aria owns placement).
/** @type {import('react').CSSProperties} */
const overlayStyle = { position: 'fixed', inset: 0 };

/** @param {{ group: import('./shortcut-help-model.js').HelpGroup, id: string }} props */
function Group({ group, id }) {
  return (
    <section className="dq-help-group" aria-labelledby={id}>
      <h3 className="dq-help-scope" id={id}>
        {group.title}
      </h3>
      <ul className="dq-help-list">
        {group.rows.map((row) => (
          <li key={row.id} className="dq-help-row" data-dq-action={row.id}>
            <span className="dq-help-label">{row.label}</span>
            <span className="dq-help-keys">
              {row.chords.map((chord) => (
                <kbd key={chord} className="dq-kbd">
                  {chord}
                </kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** @param {{ id: string, close: () => void }} props */
function HelpHeader({ id, close }) {
  const t = useT();
  return (
    <header className="dq-help-header">
      <Heading slot="title" id={id} className="dq-help-title">
        {t('shell.shortcut.help.title')}
      </Heading>
      <Button className="dq-btn dq-btn--quiet" onPress={close}>
        {t('shell.shortcut.help.close')}
      </Button>
    </header>
  );
}

/** The rows for the open dialog, built from the keymap each time it opens. @param {boolean} isOpen @param {((id: string) => import('./shortcut-help-model.js').ActionInfo | undefined) | undefined} describe */
function useHelpGroups(isOpen, describe) {
  const t = useT();
  const keymap = useKeymap();
  const permissions = useSelector(selectSession)?.permissions;
  return useMemo(
    () =>
      isOpen
        ? buildShortcutHelp({
            keymap,
            translate: t,
            describe,
            can: (atom) => permissions?.includes(atom) === true,
          })
        : [],
    [isOpen, keymap, t, describe, permissions],
  );
}

/**
 * @param {{ isOpen: boolean, onOpenChange: (open: boolean) => void,
 *   describe?: (id: string) => import('./shortcut-help-model.js').ActionInfo | undefined, namespaces?: string[] }} props
 */
export default function ShortcutHelp({ isOpen, onOpenChange, describe, namespaces = [] }) {
  const titleId = useId();
  useInstallStyles('shortcut-help', helpCss);
  // Feature shortcut labels live in the namespaces of their features, which are otherwise loaded on route entry.
  useNamespaces(isOpen ? namespaces : []);
  useKeyScope('dialog', { active: isOpen });
  const groups = useHelpGroups(isOpen, describe);
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="dq-help-overlay"
      style={overlayStyle}
    >
      <Modal className="dq-help-modal">
        <Dialog className="dq-help" aria-labelledby={titleId}>
          {({ close }) => (
            <>
              <HelpHeader id={titleId} close={close} />
              {/* A scroll container must be reachable by keyboard when it holds no focusable content. */}
              {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scroll container must be keyboard reachable */}
              {/* biome-ignore lint/a11y/useSemanticElements: labelled region on a div, not a section */}
              <div className="dq-help-body" tabIndex={0} role="region" aria-labelledby={titleId}>
                {groups.map((g) => (
                  <Group key={g.scope} group={g} id={`${titleId}-${g.scope}`} />
                ))}
              </div>
            </>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
