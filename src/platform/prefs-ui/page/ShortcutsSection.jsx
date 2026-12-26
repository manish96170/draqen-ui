import { useId, useState } from 'react';
import { useNamespaces, useT } from '@/platform/i18n/react.js';
import { useKeymap, useKeymapSnapshot } from '@/platform/keymap/react.jsx';
import { resolveSavedOverrides } from '@/platform/keymap/saved-overrides.js';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { Banner, Button, Input } from '@/ui-kit';
import { usePrefs, usePrefsClient } from '../prefs-context.js';
import { LockHint, PrefField } from './PrefField.jsx';
import { ShortcutGroups } from './ShortcutGroups.jsx';
import { ShortcutFooter } from './ShortcutFooter.jsx';
import { savedBindings } from './shortcut-edit.js';
import { humanizeAction, shortcutGroups } from './shortcut-groups.js';
import { reservedOwner } from './shortcut-reserved-label.js';
import { useShortcutEditor } from './use-shortcut-editor.js';
import css from './shortcuts.css?dq';

/** @param {{ editor: ReturnType<typeof useShortcutEditor>, keymap: import('@/platform/keymap/keymap.js').Keymap }} props */
function Conflict({ editor, keymap }) {
  const t = useT();
  if (!editor.conflict) return null;
  const action = keymap.actions().find((a) => a.id === editor.conflict?.other);
  const label = action?.labelKey
    ? // i18n-key: shell.shortcut.command_menu.label, shell.shortcut.help.label
      t(action.labelKey)
    : humanizeAction(action?.id ?? editor.conflict.other);
  return (
    <div className="dq-shortcut-conflict" role="status">
      <p>{t('prefs.shortcuts.conflict', { action: label })}</p>
      <Button onPress={editor.swap}>{t('prefs.shortcuts.swap')}</Button>
      <Button onPress={editor.close}>{t('prefs.shortcuts.cancel')}</Button>
    </div>
  );
}

/** @param {{ query: string, setQuery: (value: string) => void }} props */
function Search({ query, setQuery }) {
  const id = useId();
  const t = useT();
  return (
    <div>
      <label htmlFor={id}>{t('prefs.shortcuts.search')}</label>
      <Input id={id} type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
    </div>
  );
}

/** @param {{ groups: ReturnType<typeof shortcutGroups>, editor: ReturnType<typeof useShortcutEditor>, keymap: import('@/platform/keymap/keymap.js').Keymap, locked: boolean }} props */
function Listing({ groups, editor, keymap, locked }) {
  const t = useT();
  return (
    <>
      <p role="status" className="dq-shortcut-live">
        {editor.recording ? t('prefs.shortcuts.recording') : ''}
      </p>
      <Conflict editor={editor} keymap={keymap} />
      {editor.multiple && <p role="alert">{t('prefs.shortcuts.swap_multiple')}</p>}
      {editor.reserved && (
        <p role="alert">
          {t('prefs.shortcuts.reserved', { owner: reservedOwner(t, editor.reserved) })}
        </p>
      )}
      {editor.invalid && <p role="alert">{t('prefs.shortcuts.invalid')}</p>}
      <ShortcutGroups
        groups={groups}
        locked={locked}
        recording={editor.recording}
        start={editor.start}
        reset={editor.reset}
      />
      {!groups.length && <p>{t('prefs.shortcuts.empty')}</p>}
    </>
  );
}

export default function ShortcutsSection() {
  useNamespaces(['shell']);
  const t = useT();
  const client = usePrefsClient();
  const prefs = usePrefs();
  const keymap = useKeymap();
  useKeymapSnapshot();
  useInstallStyles('shortcuts-prefs', css);
  const [query, setQuery] = useState('');
  const lockId = useId();
  const locked = prefs.locked.includes('shortcut_overrides');
  const editor = useShortcutEditor(keymap, client);
  const ignored = resolveSavedOverrides(keymap.actions(), {
    platform: keymap.platform,
    bindings: savedBindings(client),
  }).ignored;
  const groups = shortcutGroups(keymap, t, query);
  return (
    <div className="dq-prefs__section">
      <PrefField
        prefKey="disable_single_key_shortcuts"
        kind="switch"
        label={t('prefs.shortcuts.disable_single')}
      />
      <p>{t('prefs.shortcuts.single_key_hint')}</p>
      {ignored.length > 0 && <Banner tone="warning">{t('prefs.shortcuts.ignored')}</Banner>}
      {locked && (
        <p id={lockId}>
          <LockHint source={prefs.sources.shortcut_overrides} />
        </p>
      )}
      <Search query={query} setQuery={setQuery} />
      <Listing groups={groups} editor={editor} keymap={keymap} locked={locked} />
      <ShortcutFooter
        keymap={keymap}
        client={client}
        locked={locked || !!editor.recording}
        lockId={locked ? lockId : undefined}
      />
    </div>
  );
}
