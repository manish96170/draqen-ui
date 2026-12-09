import { describe, expect, it } from 'vitest';
import {
  ariaKeyShortcuts,
  chordLabels,
  detectPlatform,
  formatChord,
  parseChord,
  startsWithBareKey,
  stepFromEvent,
} from './chord.js';

/** @param {Record<string, unknown>} e */
const ev = (e) => /** @type {any} */ ({ code: '', ...e });

describe('parseChord', () => {
  it('lower-cases keys and orders modifiers canonically', () => {
    expect(parseChord('Shift+Mod+K', 'mac')).toEqual(['mod+shift+k']);
    expect(parseChord('Alt+Shift+Ctrl+Mod+x', 'mac')).toEqual(['mod+ctrl+alt+shift+x']);
  });
  it('splits sequences on whitespace', () => {
    expect(parseChord('G  I', 'win')).toEqual(['g', 'i']);
    expect(parseChord('Mod+Shift+Space x', 'win')).toEqual(['mod+shift+space', 'x']);
  });
  it('Ctrl is Mod outside macOS and stays Ctrl on macOS', () => {
    expect(parseChord('Ctrl+k', 'win')).toEqual(['mod+k']);
    expect(parseChord('Ctrl+k', 'linux')).toEqual(['mod+k']);
    expect(parseChord('Ctrl+k', 'mac')).toEqual(['ctrl+k']);
    expect(parseChord('Cmd+k', 'mac')).toEqual(['mod+k']);
  });
  it('knows key aliases and punctuation keys', () => {
    expect(parseChord('Esc', 'mac')).toEqual(['escape']);
    expect(parseChord('Return', 'mac')).toEqual(['enter']);
    expect(parseChord('Mod+Up', 'mac')).toEqual(['mod+arrowup']);
    expect(parseChord('Mod+/', 'mac')).toEqual(['mod+/']);
    expect(parseChord('Mod++', 'mac')).toEqual(['mod++']);
    expect(parseChord('?', 'mac')).toEqual(['?']);
  });
  it('rejects empty and malformed chords', () => {
    expect(() => parseChord('  ', 'mac')).toThrow(/empty/);
    expect(() => parseChord('Mod+', 'mac')).toThrow(/invalid/);
    expect(() => parseChord('Shift', 'mac')).toThrow(/invalid/);
  });
  it('startsWithBareKey tells single-key bindings from modified ones', () => {
    expect(startsWithBareKey(['g', 'i'])).toBe(true);
    expect(startsWithBareKey(['shift+p'])).toBe(true);
    expect(startsWithBareKey(['mod+k'])).toBe(false);
    expect(startsWithBareKey(['escape'])).toBe(false);
  });
});

describe('stepFromEvent', () => {
  it('maps letters, digits and named keys', () => {
    expect(stepFromEvent(ev({ key: 'g' }), 'win')).toBe('g');
    expect(stepFromEvent(ev({ key: 'G', shiftKey: true }), 'win')).toBe('shift+g');
    expect(stepFromEvent(ev({ key: '7' }), 'win')).toBe('7');
    expect(stepFromEvent(ev({ key: 'Enter', ctrlKey: true }), 'win')).toBe('mod+enter');
    expect(stepFromEvent(ev({ key: 'ArrowUp', altKey: true }), 'win')).toBe('alt+arrowup');
    expect(stepFromEvent(ev({ key: 'Escape' }), 'mac')).toBe('escape');
  });
  it('Mod is Meta on macOS and Ctrl elsewhere', () => {
    expect(stepFromEvent(ev({ key: 'k', metaKey: true }), 'mac')).toBe('mod+k');
    expect(stepFromEvent(ev({ key: 'k', ctrlKey: true }), 'mac')).toBe('ctrl+k');
    expect(stepFromEvent(ev({ key: 'k', ctrlKey: true }), 'linux')).toBe('mod+k');
    expect(stepFromEvent(ev({ key: 'k', metaKey: true }), 'win')).toBeNull();
  });
  it('ignores modifier-only and unidentified events', () => {
    for (const key of ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Dead', 'Unidentified']) {
      expect(stepFromEvent(ev({ key }), 'mac')).toBeNull();
    }
  });
  it('drops Shift for punctuation: `?` is bound as `?`', () => {
    expect(stepFromEvent(ev({ key: '?', shiftKey: true, code: 'Slash' }), 'win')).toBe('?');
    expect(stepFromEvent(ev({ key: '/', ctrlKey: true, code: 'Slash' }), 'win')).toBe('mod+/');
  });
  it('treats AltGr as a typed character, not as Ctrl+Alt', () => {
    const e = ev({
      key: '@',
      ctrlKey: true,
      altKey: true,
      getModifierState: (/** @type {string} */ k) => k === 'AltGraph',
    });
    expect(stepFromEvent(e, 'win')).toBe('@');
  });
  it('uses the physical key for non-Latin layouts and macOS Option dead keys', () => {
    expect(stepFromEvent(ev({ key: '\u0447', code: 'KeyX' }), 'win')).toBe('x');
    expect(stepFromEvent(ev({ key: '\u00e7', code: 'KeyC', altKey: true }), 'mac')).toBe('alt+c');
    expect(stepFromEvent(ev({ key: '\u00a1', code: 'Digit1', altKey: true }), 'mac')).toBe('alt+1');
  });
});

// The Mod+Shift+Space leader is read from event.code, so it is the same on every layout; the follow-up key
// is the character the layout produces (synthetic fixtures, as in the docs layout table).
describe('Mod+Shift+Space leader on layouts', () => {
  const layouts = {
    QWERTY: { x: 'x', l: 'l' },
    AZERTY: { x: 'x', l: 'l' },
    QWERTZ: { x: 'x', l: 'l' },
    Nordic: { x: 'x', l: 'l' },
  };
  for (const [name, keys] of Object.entries(layouts)) {
    it(`${name}: leader then letter`, () => {
      const leader = ev({ key: ' ', code: 'Space', ctrlKey: true, shiftKey: true });
      expect(stepFromEvent(leader, 'win')).toBe('mod+shift+space');
      expect(stepFromEvent(ev({ key: keys.x, code: 'KeyX' }), 'win')).toBe('x');
      expect(stepFromEvent(ev({ key: keys.l, code: 'KeyL' }), 'win')).toBe('l');
    });
  }
  it('a dead-key layout still reports Space by code', () => {
    const leader = ev({ key: '\u00a0', code: 'Space', metaKey: true, shiftKey: true });
    expect(stepFromEvent(leader, 'mac')).toBe('mod+shift+space');
  });
});

describe('labels', () => {
  it('uses symbols on macOS', () => {
    expect(formatChord('Mod+k', 'mac')).toBe('\u2318K');
    expect(formatChord('Mod+Alt+Shift+p', 'mac')).toBe('\u2318\u2325\u21e7P');
    expect(formatChord('Mod+Enter', 'mac')).toBe('\u2318\u21b5');
  });
  it('uses words elsewhere', () => {
    expect(formatChord('Mod+k', 'win')).toBe('Ctrl+K');
    expect(formatChord('Mod+Alt+Shift+p', 'linux')).toBe('Ctrl+Alt+Shift+P');
    expect(formatChord('Mod+Up', 'win')).toBe('Ctrl+Up');
  });
  it('labels each step of a sequence', () => {
    expect(chordLabels('g i', 'mac')).toEqual(['G', 'I']);
    expect(formatChord('g i', 'win')).toBe('G I');
    expect(chordLabels('Mod+Shift+Space x', 'win')).toEqual(['Ctrl+Shift+Space', 'X']);
  });
  it('builds aria-keyshortcuts', () => {
    expect(ariaKeyShortcuts('Mod+k', 'mac')).toBe('Meta+K');
    expect(ariaKeyShortcuts('Mod+k', 'win')).toBe('Control+K');
    expect(ariaKeyShortcuts('Alt+ArrowUp', 'win')).toBe('Alt+ArrowUp');
  });
});

describe('detectPlatform', () => {
  it('reads userAgentData, then platform, then the user agent', () => {
    expect(detectPlatform({ userAgentData: { platform: 'macOS' } })).toBe('mac');
    expect(detectPlatform({ platform: 'iPhone' })).toBe('mac');
    expect(detectPlatform({ platform: 'Win32' })).toBe('win');
    expect(detectPlatform({ userAgent: 'X11; Linux x86_64' })).toBe('linux');
    expect(detectPlatform({ platform: '', userAgent: 'Macintosh; Intel Mac OS X' })).toBe('mac');
    expect(detectPlatform(undefined)).toBeTypeOf('string');
  });
  it('prefers the reported platform over a spoofed user agent', () => {
    const ua =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';
    expect(detectPlatform({ platform: 'Linux x86_64', userAgent: ua })).toBe('linux');
    expect(detectPlatform({ userAgentData: { platform: 'Windows' }, platform: 'MacIntel' })).toBe(
      'win',
    );
  });
});
