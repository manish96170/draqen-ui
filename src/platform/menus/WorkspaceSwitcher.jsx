import { useEffect, useRef } from 'react';
import {
  Button,
  Dialog,
  Heading,
  ListBox,
  ListBoxItem,
  Modal,
  ModalOverlay,
} from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { useKeyScope } from '@/platform/keymap/react.jsx';
import { workspacesOf } from './model.js';
import { useMenuActions, useMenuState } from './use-menu-actions.js';

// Overlay position is inline: our CSS never sets position/top/left (React Aria owns placement).
/** @type {import('react').CSSProperties} */
const overlayStyle = { position: 'fixed', inset: 0 };

/** @param {Element | null} from @param {string} workspaceId */
const announceSwitch = (from, workspaceId) =>
  from?.dispatchEvent(
    new CustomEvent('draqen:switch-workspace', {
      bubbles: true,
      composed: true,
      detail: { workspaceId },
    }),
  );

/** @param {{ workspaces: import('./model.js').WorkspaceRef[], current?: string, onChoose: (id: string) => void, close: () => void }} props */
function SwitcherBody({ workspaces, current, onChoose, close }) {
  const t = useT();
  return (
    <>
      <Heading slot="title" id="dq-switcher-title" className="dq-dlg-title">
        {t('shell.menu.switcher.title')}
      </Heading>
      <ListBox
        className="dq-dlg-list"
        aria-label={t('shell.menu.switcher.list')}
        onAction={(key) => onChoose(String(key))}
      >
        {workspaces.map((w) => (
          <ListBoxItem key={w.id} id={w.id} textValue={w.name} className="dq-dlg-item">
            <span className="dq-menu-label">{w.name}</span>
            {w.id === current ? (
              <span className="dq-dlg-current">{t('shell.menu.switcher.current')}</span>
            ) : null}
          </ListBoxItem>
        ))}
      </ListBox>
      <div className="dq-dlg-actions">
        <Button className="dq-btn dq-btn--quiet" onPress={close}>
          {t('shell.menu.switcher.close')}
        </Button>
      </div>
    </>
  );
}

/**
 * List dialog behind "Switch workspace" (`O W`). Choosing another workspace tells the host with
 * `draqen:switch-workspace`; the host owns the switch.
 * @param {{ session: any }} props
 */
export function WorkspaceSwitcher({ session }) {
  const { controller } = useMenuActions();
  const { switcher } = useMenuState(controller);
  const workspaces = workspacesOf(session.workspaces);
  const current = session.workspace?.id;
  const anchor = useRef(/** @type {HTMLDivElement | null} */ (null));
  useKeyScope('dialog', { active: switcher });
  useEffect(() => {
    if (switcher && workspaces.length < 2) controller.closeSwitcher();
  }, [switcher, workspaces.length, controller]);
  const choose = (/** @type {string} */ id) => {
    controller.closeSwitcher();
    if (id !== current) announceSwitch(anchor.current, id);
  };
  return (
    <div ref={anchor} hidden data-dq-menus-anchor="">
      <ModalOverlay
        isOpen={switcher}
        onOpenChange={(open) => !open && controller.closeSwitcher()}
        isDismissable
        className="dq-dlg-overlay"
        style={overlayStyle}
      >
        <Modal className="dq-dlg-modal">
          <Dialog className="dq-dlg" aria-labelledby="dq-switcher-title">
            {({ close }) => (
              <SwitcherBody
                workspaces={workspaces}
                current={current}
                onChoose={choose}
                close={close}
              />
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </div>
  );
}
