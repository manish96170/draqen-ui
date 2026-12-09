// Chord grammar (F26 9.5): parsing, event normalisation and platform-aware labels. Pure, no React.
// A chord is space-separated steps (`g i`); a step is `Mod+Shift+k`. `Mod` is Cmd on macOS, Ctrl elsewhere.
// Canonical step: modifiers in the order mod, ctrl, alt, shift, then the lower-case key name.

/** @typedef {'mac' | 'win' | 'linux'} Platform */

const MOD_ORDER = ['mod', 'ctrl', 'alt', 'shift'];
const MOD_ALIASES = /** @type {Record<string, string>} */ ({
  mod: 'mod',
  cmd: 'mod',
  command: 'mod',
  meta: 'mod',
  ctrl: 'ctrl',
  control: 'ctrl',
  alt: 'alt',
  option: 'alt',
  opt: 'alt',
  shift: 'shift',
});
const KEY_ALIASES = /** @type {Record<string, string>} */ ({
  esc: 'escape',
  return: 'enter',
  spacebar: 'space',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  del: 'delete',
});
const EVENT_NAMES = /** @type {Record<string, string>} */ ({ ' ': 'space', Esc: 'escape' });
const IGNORED_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Dead']);

/** @param {{ userAgentData?: { platform?: string }, platform?: string, userAgent?: string } | undefined} [nav]
 * @returns {Platform} */
export function detectPlatform(nav = globalThis.navigator) {
  // The first hint that is set wins: a spoofed user agent (tests, browser emulation) must not
  // override the platform the browser reports, because the keys come from that platform.
  const hint = nav?.userAgentData?.platform || nav?.platform || nav?.userAgent || '';
  if (/Mac|iPhone|iPad|iPod/i.test(hint)) return 'mac';
  if (/Win/i.test(hint)) return 'win';
  return 'linux';
}

/** @param {string} step @param {Platform} platform @returns {{ mods: Set<string>, rest: string }} */
function stripModifiers(step, platform) {
  const mods = new Set();
  let rest = step;
  for (;;) {
    const i = rest.indexOf('+');
    const alias = i > 0 ? MOD_ALIASES[rest.slice(0, i).toLowerCase()] : undefined;
    if (!alias || i === rest.length - 1) return { mods, rest };
    mods.add(alias === 'ctrl' && platform !== 'mac' ? 'mod' : alias);
    rest = rest.slice(i + 1);
  }
}

/** @param {string} step @param {Platform} platform @returns {{ mods: string[], key: string }} */
function parseStep(step, platform) {
  const { mods, rest } = stripModifiers(step, platform);
  const lower = rest.toLowerCase();
  const key = KEY_ALIASES[lower] ?? lower;
  const bad = !key || key in MOD_ALIASES || /\s/.test(key) || (key.includes('+') && key.length > 1);
  if (bad) throw new Error(`invalid key step "${step}"`);
  return { mods: MOD_ORDER.filter((m) => mods.has(m)), key };
}

/** @param {{ mods: string[], key: string }} s */
const join = (s) => [...s.mods, s.key].join('+');

/**
 * @param {string} chord e.g. `Mod+K`, `g i`, `Mod+Shift+Space x`
 * @param {Platform} platform `Ctrl` is the same key as `Mod` outside macOS
 * @returns {string[]} canonical steps
 * @throws {Error} on an empty or malformed chord
 */
export function parseChord(chord, platform) {
  const steps = String(chord).trim().split(/\s+/).filter(Boolean);
  if (!steps.length) throw new Error('empty chord');
  return steps.map((s) => join(parseStep(s, platform)));
}

/** @param {string[]} steps @returns {boolean} whether the chord starts with a bare printable key */
export function startsWithBareKey(steps) {
  const first = parseStep(steps[0], 'mac');
  return first.key.length === 1 && !first.mods.some((m) => m !== 'shift');
}

/** @param {{ key: string, code?: string }} e */
function eventKey(e) {
  const { key, code = '' } = e;
  if (code === 'Space' || key === ' ') return 'space';
  if (key.length === 1) {
    if (/^[a-z0-9]$/i.test(key)) return key.toLowerCase();
    if (key.charCodeAt(0) < 128) return key;
    // Cyrillic, Greek, a macOS Option dead key: the physical key decides.
    const physical = /^Key([A-Z])$/.exec(code) ?? /^Digit(\d)$/.exec(code);
    return physical ? physical[1].toLowerCase() : key.toLowerCase();
  }
  return EVENT_NAMES[key] ?? key.toLowerCase();
}

/** @param {Parameters<typeof stepFromEvent>[0]} e @param {Platform} platform @param {boolean} punctuation */
function eventModifiers(e, platform, punctuation) {
  const mac = platform === 'mac';
  // AltGr reports Ctrl+Alt on Windows: that is a typed character, not a modifier chord.
  const altGr = !mac && e.getModifierState?.('AltGraph') === true;
  const down = new Set();
  if (mac ? e.metaKey : e.ctrlKey && !altGr) down.add('mod');
  if (mac && e.ctrlKey) down.add('ctrl');
  if (e.altKey && !altGr) down.add('alt');
  // `?` is already Shift+/: a binding says `?`, never `Shift+/`.
  if (e.shiftKey && !punctuation) down.add('shift');
  return MOD_ORDER.filter((m) => down.has(m));
}

/**
 * @param {{ key: string, code?: string, ctrlKey?: boolean, metaKey?: boolean, altKey?: boolean,
 *   shiftKey?: boolean, getModifierState?: (k: string) => boolean }} e a keydown event
 * @param {Platform} platform
 * @returns {string | null} the canonical step, or null for modifier-only and unusable events
 */
export function stepFromEvent(e, platform) {
  if (!e.key || e.key === 'Unidentified' || IGNORED_KEYS.has(e.key)) return null;
  if (platform !== 'mac' && e.metaKey) return null;
  const key = eventKey(e);
  const punctuation = key.length === 1 && !/[a-z0-9]/.test(key);
  return join({ mods: eventModifiers(e, platform, punctuation), key });
}

const MAC_MODS = /** @type {Record<string, string>} */ ({
  mod: '\u2318',
  ctrl: '\u2303',
  alt: '\u2325',
  shift: '\u21e7',
});
const OTHER_MODS = /** @type {Record<string, string>} */ ({
  mod: 'Ctrl',
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
});
const KEY_LABELS = /** @type {Record<string, [string, string]>} */ ({
  enter: ['\u21b5', 'Enter'],
  escape: ['Esc', 'Esc'],
  space: ['Space', 'Space'],
  backspace: ['\u232b', 'Backspace'],
  delete: ['\u2326', 'Delete'],
  tab: ['\u21e5', 'Tab'],
  arrowup: ['\u2191', 'Up'],
  arrowdown: ['\u2193', 'Down'],
  arrowleft: ['\u2190', 'Left'],
  arrowright: ['\u2192', 'Right'],
});

/**
 * Display labels, one per step: `\u2318K` on macOS, `Ctrl+K` elsewhere.
 * @param {string} chord @param {Platform} platform @returns {string[]}
 */
export function chordLabels(chord, platform) {
  const mac = platform === 'mac';
  return parseChord(chord, platform).map((step) => {
    const { mods, key } = parseStep(step, platform);
    const keyLabel = KEY_LABELS[key]?.[mac ? 0 : 1] ?? key.toUpperCase();
    const modLabels = mods.map((m) => (mac ? MAC_MODS : OTHER_MODS)[m]);
    return mac ? [...modLabels, keyLabel].join('') : [...modLabels, keyLabel].join('+');
  });
}

/** @param {string} chord @param {Platform} platform @returns {string} steps joined by a space */
export const formatChord = (chord, platform) => chordLabels(chord, platform).join(' ');

/** WAI-ARIA `aria-keyshortcuts` value for one chord (a single step; sequences are not expressible). */
/** @param {string} chord @param {Platform} platform @returns {string} */
export function ariaKeyShortcuts(chord, platform) {
  const [step] = parseChord(chord, platform);
  const { mods, key } = parseStep(step, platform);
  const names = /** @type {Record<string, string>} */ ({
    mod: platform === 'mac' ? 'Meta' : 'Control',
    ctrl: 'Control',
    alt: 'Alt',
    shift: 'Shift',
  });
  const k =
    key.length === 1
      ? key.toUpperCase()
      : key
          .replace(/^./, (c) => c.toUpperCase())
          .replace(/^Arrow(.)/, (_, c) => `Arrow${c.toUpperCase()}`);
  return [...mods.map((m) => names[m]), k].join('+');
}
