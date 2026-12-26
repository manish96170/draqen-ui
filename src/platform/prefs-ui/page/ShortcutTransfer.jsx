import { useId, useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { parseShortcutImport, MAX_IMPORT_BYTES } from '@/platform/keymap/saved-overrides.js';
import { Button } from '@/ui-kit';
import { saveBindings, savedBindings } from './shortcut-edit.js';
import { reservedOwner } from './shortcut-reserved-label.js';

/** @param {{ keymap: import('@/platform/keymap/keymap.js').Keymap, client: import('../prefs-client.js').PrefsClient, locked: boolean }} props */
export function ShortcutTransfer({ keymap, client, locked }) {
  const t = useT();
  const id = useId();
  const [error, setError] = useState('');
  async function load(/** @type {File | undefined} */ file) {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) return setError(t('prefs.shortcuts.import_error'));
    try {
      const result = parseShortcutImport(await file.text(), keymap.actions(), keymap.platform);
      if (!result.ok)
        return setError(
          result.reserved
            ? t('prefs.shortcuts.reserved', { owner: reservedOwner(t, result.reserved) })
            : t('prefs.shortcuts.import_error'),
        );
      setError('');
      void saveBindings(client, result.value.bindings);
    } catch {
      setError(t('prefs.shortcuts.import_error'));
    }
  }
  function download() {
    const data = JSON.stringify({ v: 1, bindings: savedBindings(client) }, null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shortcuts.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
  return (
    <div className="dq-shortcut-transfer">
      <label htmlFor={id}>{t('prefs.shortcuts.import')}</label>
      <input
        id={id}
        type="file"
        accept="application/json,.json"
        disabled={locked}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => {
          void load(e.currentTarget.files?.[0]);
          e.currentTarget.value = '';
        }}
      />
      {error && (
        <p id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      <Button onPress={download}>{t('prefs.shortcuts.export')}</Button>
    </div>
  );
}
