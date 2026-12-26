import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useKeymap } from '@/platform/keymap/react.jsx';
import { useNavigate } from '@/platform/router/react.jsx';
import { controllerFor } from './controller.js';
import { MEMBERS_PATH, PREFERENCES_PATH, SETTINGS_PATH } from './model.js';

/** @param {import('./controller.js').MenuController} controller */
export function useMenuState(controller) {
  return useSyncExternalStore(controller.subscribe, controller.getState, controller.getState);
}

/** The controller of this app element and the actions both menus and commands share.
 * @param {string | null} [_settingsTo] legacy hint, ignored: Settings always opens the shell */
export function useMenuActions(_settingsTo) {
  const keymap = useKeymap();
  const navigate = useNavigate();
  const controller = controllerFor(keymap);
  const go = useCallback(
    (/** @type {'settings' | 'members' | 'profile' | 'preferences'} */ where) => {
      const to = {
        settings: SETTINGS_PATH,
        members: MEMBERS_PATH,
        profile: '/preferences/account',
        preferences: PREFERENCES_PATH,
      }[where];
      void navigate(to);
    },
    [navigate],
  );
  return { controller, go };
}

/** @param {HTMLElement | null} origin the element the host event is raised from @param {import('./controller.js').MenuController} controller */
export function useSignOutEvent(origin, controller) {
  useEffect(() => {
    controller.configure({
      signOut: () =>
        origin?.dispatchEvent(
          new CustomEvent('draqen:sign-out', { bubbles: true, composed: true, detail: {} }),
        ),
    });
  }, [origin, controller]);
}
