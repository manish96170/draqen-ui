import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { useKeyScope } from '@/platform/keymap/react.jsx';
import { useMenuActions, useMenuState } from './use-menu-actions.js';

// Overlay position is inline: our CSS never sets position/top/left (React Aria owns placement).
/** @type {import('react').CSSProperties} */
const overlayStyle = { position: 'fixed', inset: 0 };

/** The "N unsynced changes" prompt that comes before Log out (D-F26-5): stay to let them sync, or discard and log out. */
export function LogoutPrompt() {
  const t = useT();
  const { controller } = useMenuActions();
  const { logout } = useMenuState(controller);
  useKeyScope('dialog', { active: logout !== null });
  return (
    <ModalOverlay
      isOpen={logout !== null}
      onOpenChange={(open) => !open && controller.cancelLogout()}
      className="dq-dlg-overlay"
      style={overlayStyle}
    >
      <Modal className="dq-dlg-modal">
        <Dialog role="alertdialog" className="dq-dlg" aria-labelledby="dq-logout-title">
          <Heading slot="title" id="dq-logout-title" className="dq-dlg-title">
            {t('shell.menu.logout.title')}
          </Heading>
          <p className="dq-dlg-text">{t('shell.menu.logout.pending', { count: logout ?? 0 })}</p>
          <p className="dq-dlg-text">{t('shell.menu.logout.message')}</p>
          <div className="dq-dlg-actions">
            <Button className="dq-btn" onPress={controller.cancelLogout}>
              {t('shell.menu.logout.stay')}
            </Button>
            <Button className="dq-btn dq-btn--quiet" onPress={controller.confirmLogout}>
              {t('shell.menu.logout.discard')}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
