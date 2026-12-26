import { useRef } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { Button, Kbd } from '@/ui-kit';

/** @param {{ action: import('@/platform/keymap/conflicts.js').KeyAction, label: string, keys: string[], locked: boolean,
 * recording: string, start: (id: string, button: HTMLElement) => void, reset: (id: string) => void }} props */
export function ShortcutRow({ action, label, keys, locked, recording, start, reset }) {
  const t = useT();
  const button = useRef(/** @type {HTMLButtonElement | null} */ (null));
  return (
    <div className="dq-shortcut-row">
      <span>{label}</span>
      <span className="dq-shortcut-row__keys">
        {keys.length
          ? keys.map((key) => <Kbd key={key} keys={key} />)
          : t('prefs.shortcuts.unbound')}
      </span>
      <div className="dq-shortcut-row__buttons">
        <button
          ref={button}
          type="button"
          className="dq-button"
          data-variant="secondary"
          data-size="md"
          disabled={locked || (!!recording && recording !== action.id)}
          aria-pressed={recording === action.id}
          aria-label={t('prefs.shortcuts.record_action', { action: label })}
          onClick={() => button.current && start(action.id, button.current)}
        >
          <span className="dq-button__content">
            <span className="dq-button__label">{t('prefs.shortcuts.record')}</span>
          </span>
        </button>
        <Button
          isDisabled={locked || !!recording}
          aria-label={t('prefs.shortcuts.reset_action', { action: label })}
          onPress={() => reset(action.id)}
        >
          {t('prefs.shortcuts.reset')}
        </Button>
      </div>
    </div>
  );
}
