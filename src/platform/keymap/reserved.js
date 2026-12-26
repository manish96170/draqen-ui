// The documented browser conflict audit (08-keyboard-shortcuts.md, Browser conflicts).
import { parseChord } from './chord.js';

const BROWSER = 'Chrome, Edge, Firefox or Safari';
const NAV_KEYS = new Set(['tab', 'escape']);
const GLOBAL_NAV = new Set([
  'enter',
  'space',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'home',
  'end',
  'pageup',
  'pagedown',
]);
const BROWSER_KEYS = new Set([
  'mod+w',
  'mod+t',
  'mod+n',
  'mod+r',
  'mod+l',
  'mod+p',
  'mod+q',
  'mod+0',
  'mod++',
  'mod+-',
  'mod+u',
  'mod+alt+enter',
  'mod+tab',
  'mod+shift+tab',
  'mod+shift+n',
  'mod+shift+t',
  'mod+shift+i',
  'mod+shift+p',
  'mod+shift+o',
  'mod+shift+m',
  'mod+shift+a',
  'mod+shift+s',
  'mod+shift+f',
  'mod+shift+l',
  'mod+shift+v',
  'mod+shift+w',
  'mod+.',
  'mod+shift+.',
  'alt+arrowleft',
  'alt+arrowright',
  'alt+f',
  'alt+n',
  'alt+c',
  'alt+v',
  'alt+u',
  'alt+shift+arrowup',
  'alt+shift+arrowdown',
  '/',
  "'",
]);

/** @param {string} step @param {import('./conflicts.js').KeyAction} action */
function navigationReservation(step, action) {
  const key = step.split('+').at(-1);
  return (
    (key && NAV_KEYS.has(key)) || ((action.scope ?? 'global') === 'global' && GLOBAL_NAV.has(step))
  );
}

/** @param {string} step @param {import('./chord.js').Platform} platform @param {import('./conflicts.js').KeyAction} action */
function macInputReservation(step, platform, action) {
  if (platform !== 'mac') return false;
  return (
    (action.scope === 'editor' && /^alt\+[a-z]$/.test(step)) ||
    (action.allowInEditor && /^alt\+arrow(?:up|down)$/.test(step))
  );
}

/** @param {string} step @param {import('./chord.js').Platform} platform @param {import('./conflicts.js').KeyAction} action */
function stepReservation(step, platform, action) {
  if (navigationReservation(step, action)) return 'keyboard navigation';
  if (step === 'mod+k' && action.id !== 'app.command_menu') return BROWSER;
  if (step === 'mod+/' && action.id !== 'app.shortcut_help') return BROWSER;
  if (BROWSER_KEYS.has(step) || /^alt\+[1-8]$/.test(step)) return BROWSER;
  if (step === 'mod+j' && platform !== 'mac') return BROWSER;
  if (/^mod\+alt\+[hjkmprtfv]$/.test(step)) return 'the operating system';
  if (platform === 'linux' && /^mod\+alt\+[a-z]$/.test(step)) return 'the operating system';
  if (macInputReservation(step, platform, action)) return 'macOS text input';
  if (platform !== 'mac' && /^alt\+shift\+[a-z]$/.test(step)) return 'keyboard layout switching';
  if (
    (action.scope ?? 'global') === 'global' &&
    /^mod\+(?:[fbisaxcvz]|delete|backspace)$/.test(step)
  )
    return 'browser or text editing';
  return null;
}

/** Claims in the audit include unverified platform differences; fail closed.
 * @param {string} chord @param {import('./chord.js').Platform} platform
 * @param {import('./conflicts.js').KeyAction} action @returns {string | null} */
export function reservedBy(chord, platform, action) {
  return (
    parseChord(chord, platform)
      .map((step) => stepReservation(step, platform, action))
      .find(Boolean) ?? null
  );
}
