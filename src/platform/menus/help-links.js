// What the Help menu lists, as data (ui/shell.md 2.3, PAR-1). Pure, no React, so the rules are testable without a DOM.
// Help links are settings, off by default: no vendor URL is built in. A host `features.help` object overrides the
// workspace values, one key at a time.

export const HELP_URL_MAX = 2048;

/** Registry key, `features.help` key and label of each link, in menu order. */
export const HELP_LINKS = /** @type {const} */ ([
  { id: 'docs', setting: 'help.docs_url', labelKey: 'shell.menu.help.docs' },
  { id: 'contact', setting: 'help.contact_url', labelKey: 'shell.menu.help.contact' },
  { id: 'community', setting: 'help.community_url', labelKey: 'shell.menu.help.community' },
  { id: 'status', setting: 'help.status_url', labelKey: 'shell.menu.help.status' },
  { id: 'changelog', setting: 'help.changelog_url', labelKey: 'shell.menu.help.changelog' },
]);

/** @typedef {{ docs_url?: unknown, contact_url?: unknown, community_url?: unknown, status_url?: unknown,
 *   changelog_url?: unknown, customers?: unknown }} HostHelp */
/** @typedef {{ help?: HostHelp | null, downloadApp?: unknown }} HostFeatures the `features` property of the host element */

/** An https URL of at most 2,048 characters, or null. No other scheme is ever linked. @param {unknown} value @returns {string | null} */
export function httpsUrl(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text || text.length > HELP_URL_MAX) return null;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' && url.hostname ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * The URL of every help link that is set. A key present in the host object wins (an empty host value hides the
 * link even when the workspace sets one); other keys come from the workspace settings.
 * @param {{ settings?: Record<string, unknown> | null, host?: HostFeatures | null }} o
 * @returns {Record<string, string>} link id to URL
 */
export function resolveHelpLinks({ settings, host }) {
  const hostHelp = host?.help && typeof host.help === 'object' ? host.help : null;
  /** @type {Record<string, string>} */
  const out = {};
  for (const { id, setting } of HELP_LINKS) {
    const key = /** @type {keyof HostHelp} */ (setting.slice('help.'.length));
    const raw = hostHelp && key in hostHelp ? hostHelp[key] : settings?.[setting];
    const url = httpsUrl(raw);
    if (url) out[id] = url;
  }
  return out;
}

/**
 * Entries of the help menu, in order, or `null` when there is no help button at all (customers, unless the host
 * sets `features.help.customers`). `menu: false` means the button opens the shortcut dialog directly.
 * @param {{ staff: boolean, settings?: Record<string, unknown> | null, host?: HostFeatures | null }} o
 * @returns {{ menu: boolean, entries: { id: string, labelKey: string, href?: string, shortcut?: string }[] } | null}
 */
export function helpEntries({ staff, settings, host }) {
  if (!staff && host?.help?.customers !== true) return null;
  const links = resolveHelpLinks({ settings, host });
  const download = httpsUrl(host?.downloadApp);
  const entries = [
    { id: 'shortcuts', labelKey: 'shell.menu.help.shortcuts', shortcut: 'app.shortcut_help' },
    ...(download ? [{ id: 'download', labelKey: 'shell.menu.help.download', href: download }] : []),
    ...HELP_LINKS.filter((l) => links[l.id]).map((l) => ({
      id: l.id,
      labelKey: l.labelKey,
      href: links[l.id],
    })),
  ];
  return { menu: entries.length > 1, entries };
}
