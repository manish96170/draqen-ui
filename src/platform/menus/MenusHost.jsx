import { useEffect, useRef, useState } from 'react';
import { SETTINGS_ACTION, SWITCH_WORKSPACE_ACTION } from '@/platform/keymap/core-shortcuts.js';
import { useShortcut } from '@/platform/keymap/react.jsx';
import { useT } from '@/platform/i18n/react.js';
import { menuCommands } from './menu-commands.js';
import { workspacesOf } from './model.js';
import { useMenuActions, useSignOutEvent } from './use-menu-actions.js';

/**
 * Shortcuts `G S` and `O W`, the command menu entries and the origin of the `draqen:sign-out` host event. Renders
 * one hidden element; the dialogs are rendered by their own components.
 * @param {{ session: any, staff: boolean, commands?: import('@/platform/command/registry.js').CommandRegistry,
 *   settingsTo?: string | null }} props
 */
export function MenusHost({ session, staff, commands, settingsTo }) {
  const t = useT();
  const { controller, go } = useMenuActions(settingsTo);
  const [origin, setOrigin] = useState(/** @type {HTMLElement | null} */ (null));
  useSignOutEvent(origin, controller);
  const canSwitch = staff && workspacesOf(session.workspaces).length >= 2;
  const live = useRef({ go, canSwitch, staff });
  live.current = { go, canSwitch, staff };
  useShortcut(SETTINGS_ACTION, () => staff && (go('settings'), true));
  useShortcut(SWITCH_WORKSPACE_ACTION, () => canSwitch && (controller.openSwitcher(), true));
  useEffect(
    () =>
      commands?.register({
        id: 'menus',
        priority: 150,
        items: () => menuCommands({ t, controller, live }),
      }),
    [commands, controller, t],
  );
  return <span ref={setOrigin} hidden data-dq-menus-host="" />;
}
