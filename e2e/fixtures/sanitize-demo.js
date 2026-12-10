// F26-U42 e2e page: inserts payloads through platform/sanitize into a shadow root (default) or the
// light DOM (?mount=light) and reports what the browser ended up with.
import { hasNativeSanitizer, sanitizeHtml, setSanitizedHtml } from '@/platform/sanitize/index.js';
import { CORPUS, assertInert } from '@/platform/sanitize/__tests__/corpus.testkit.js';

const light = new URLSearchParams(location.search).get('mount') === 'light';
const slot = /** @type {HTMLElement} */ (document.getElementById('slot'));
const target = document.createElement('div');
slot.append(target);
const root = light ? target : target.attachShadow({ mode: 'open' });

/** @type {any} */ (window).__sanitize = {
  corpus: CORPUS,
  native: hasNativeSanitizer(),
  /** @param {string} payload @param {{ profile?: 'rich' | 'inline' | 'svg', native?: boolean }} [options] */
  async insert(payload, options) {
    await setSanitizedHtml(root, payload, options);
    const probe = document.createElement('div');
    probe.append(...[...root.childNodes].map((n) => n.cloneNode(true)));
    return {
      problems: assertInert(probe),
      html: probe.innerHTML,
      fired: /** @type {any} */ (window).__x ?? null,
    };
  },
  /** @param {string} payload @param {{ profile?: 'rich' | 'inline' | 'svg', native?: boolean }} [options] */
  string: (payload, options) => sanitizeHtml(payload, options),
};
document.documentElement.dataset.ready = 'true';
