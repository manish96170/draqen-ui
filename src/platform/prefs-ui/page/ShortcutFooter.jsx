import { useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { Button, Dialog } from '@/ui-kit';
import { ShortcutTransfer } from './ShortcutTransfer.jsx';
import { saveBindings } from './shortcut-edit.js';

/** @param {{ keymap: import('@/platform/keymap/keymap.js').Keymap, client: import('../prefs-client.js').PrefsClient, locked: boolean, lockId?: string }} props */
export function ShortcutFooter({ keymap, client, locked, lockId }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div>
        <Button isDisabled={locked} aria-describedby={lockId} onPress={() => setOpen(true)}>
          {t('prefs.shortcuts.reset_all')}
        </Button>
      </div>
      <ShortcutTransfer keymap={keymap} client={client} locked={locked} />
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={t('prefs.shortcuts.reset_all_title')}
        description={t('prefs.shortcuts.reset_all_description')}
        closeLabel={t('prefs.shortcuts.cancel')}
      >
        <div className="dq-shortcut-actions">
          <Button data-autofocus onPress={() => setOpen(false)}>
            {t('prefs.shortcuts.cancel')}
          </Button>
          <Button
            variant="danger"
            onPress={() => {
              void saveBindings(client, {});
              setOpen(false);
            }}
          >
            {t('prefs.shortcuts.reset_all')}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
