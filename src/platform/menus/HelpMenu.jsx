import { useState } from 'react';
import { Button, Menu, MenuTrigger, Popover } from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { Item } from './MenuParts.jsx';
import { helpEntries } from './help-links.js';
import { openShortcutHelp } from './menu-commands.js';

const HelpIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" role="presentation" focusable="false">
    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
    <path
      d="M6.2 6.3a1.9 1.9 0 1 1 2.7 1.7c-.6.3-.9.7-.9 1.3M8 11.4v.1"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

/** The `features` property of the host element (the embedding page sets it; read when the menu renders). @param {Element | null} el */
function hostFeatures(el) {
  const node = el?.closest('.dq-root')?.getRootNode();
  const app = node instanceof ShadowRoot ? node.host : el?.closest('draqen-app');
  const features = /** @type {any} */ (app)?.features;
  return features && typeof features === 'object' ? features : null;
}

/**
 * Help menu: the help button of the top bar. Opens the shortcut dialog directly while no help link is set, a menu
 * (Keyboard shortcuts, Download apps, then the links that are set) otherwise. Links open in a new tab with
 * `rel="noopener noreferrer"`.
 * @param {{ session: any, staff: boolean, commands: import('@/platform/command/registry.js').CommandRegistry }} props
 */
export function HelpMenu({ session, staff, commands }) {
  const t = useT();
  const [slot, setSlot] = useState(/** @type {HTMLSpanElement | null} */ (null));
  const help = slot
    ? helpEntries({ staff, settings: session.settings, host: hostFeatures(slot) })
    : null;
  const label = t('shell.menu.help.button');
  const showHelp = () => openShortcutHelp(commands, t);
  // i18n-key: shell.menu.help.shortcuts, shell.menu.help.download, shell.menu.help.docs, shell.menu.help.contact, shell.menu.help.community, shell.menu.help.status, shell.menu.help.changelog
  const text = (/** @type {string} */ key) => t(key);
  return (
    <span className="dq-help-slot" data-dq-menu="help" ref={setSlot}>
      {!help ? null : !help.menu ? (
        <Button className="dq-help-btn" aria-label={label} onPress={showHelp}>
          <HelpIcon />
        </Button>
      ) : (
        <MenuTrigger>
          <Button className="dq-help-btn" aria-label={label}>
            <HelpIcon />
          </Button>
          <Popover className="dq-menu-pop" placement="bottom end">
            <Menu className="dq-menu" aria-label={t('shell.menu.help.aria')}>
              {help.entries.map((e) => (
                <Item
                  key={e.id}
                  id={e.id}
                  label={text(e.labelKey)}
                  shortcut={e.shortcut}
                  href={e.href}
                  newTab={t('shell.menu.help.new_tab')}
                  onAction={e.href ? undefined : showHelp}
                />
              ))}
            </Menu>
          </Popover>
        </MenuTrigger>
      )}
    </span>
  );
}
