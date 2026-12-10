import { Button, Menu, MenuTrigger, Popover, Separator } from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { Item } from './MenuParts.jsx';
import { workspaceEntries, workspacesOf } from './model.js';
import { useMenuActions } from './use-menu-actions.js';

/** @param {{ session: any, settingsTo?: string | null }} props */
function Entries({ session, settingsTo }) {
  const t = useT();
  const { controller, go } = useMenuActions(settingsTo);
  const run = {
    settings: () => go('settings'),
    members: () => go('members'),
    switch: () => controller.openSwitcher(),
    logout: () => void controller.logout(),
  };
  const entries = workspaceEntries({
    staff: true,
    can: (atom) => session.permissions?.includes(atom) === true,
    workspaces: workspacesOf(session.workspaces),
  });
  // i18n-key: shell.menu.workspace.settings, shell.menu.workspace.members, shell.menu.workspace.switch, shell.menu.logout.item
  const label = (/** @type {string} */ key) => t(key);
  return entries.flatMap((e) => [
    ...(e.id === 'logout' ? [<Separator key="sep" className="dq-menu-sep" />] : []),
    <Item
      key={e.id}
      id={e.id}
      label={label(e.labelKey)}
      shortcut={e.shortcut}
      danger={e.id === 'logout'}
      onAction={run[e.id]}
    />,
  ]);
}

/**
 * Workspace menu: the workspace name at the top of the sidebar (staff layout only).
 * @param {{ session: any, settingsTo?: string | null }} props
 */
export function WorkspaceMenu({ session, settingsTo }) {
  const t = useT();
  const name = session.workspace?.name || t('shell.menu.workspace.default_name');
  return (
    <div className="dq-menu-slot" data-dq-menu="workspace">
      <MenuTrigger>
        <Button className="dq-menu-btn" aria-label={t('shell.menu.workspace.button', { name })}>
          <span className="dq-menu-btn-text">{name}</span>
        </Button>
        <Popover className="dq-menu-pop" placement="bottom start">
          <Menu className="dq-menu" aria-label={t('shell.menu.workspace.aria')}>
            <Entries session={session} settingsTo={settingsTo} />
          </Menu>
        </Popover>
      </MenuTrigger>
    </div>
  );
}
