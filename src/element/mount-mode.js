// Mount-mode policy (ADR-016 section 5, confirmed by the cross-browser spike). No React here.
//   auto  = `embedded` attribute (or mode=embedded|fullscreen) AND attachShadow present -> shadow root (open)
//   else  -> light DOM (no shadow root; standalone PWA, Capacitor, Tauri default)
// An explicit `mount="shadow|light"` attribute overrides auto (shadow still needs attachShadow).
// The mode is fixed at first connect. `enableShadowDOM` (React Aria) is a page-global flag, so the
// page has ONE mount mode: a later element asking for another mode warns and uses the page's mode.
// The flag cannot be switched off again, so `racShadow` stays set after the last shadow element is
// gone: a later light-mode element still works (React Aria's shadow-aware code paths are a superset
// of the light-DOM ones) but warns that the page is no longer pristine.

export const MODES = ['embedded', 'fullscreen', 'standalone'];

/** @param {string | null | undefined} value @param {boolean} embedded @returns {'embedded'|'fullscreen'|'standalone'} */
export function normalizeMode(value, embedded) {
  const v = MODES.find((m) => m === value);
  return /** @type {'embedded'|'fullscreen'|'standalone'} */ (
    v ?? (embedded ? 'embedded' : 'standalone')
  );
}

/**
 * @param {{ embedded: boolean, mode?: string | null, mount?: string | null, canShadow: boolean }} o
 * @returns {'shadow' | 'light'}
 */
export function resolveMountMode({ embedded, mode, mount, canShadow }) {
  if (!canShadow) return 'light';
  if (mount === 'shadow') return 'shadow';
  if (mount === 'light') return 'light';
  return embedded || mode === 'embedded' || mode === 'fullscreen' ? 'shadow' : 'light';
}

/** @type {{ mode: 'shadow' | 'light' | null, count: number, racShadow: boolean }} */
const page = { mode: null, count: 0, racShadow: false };

/** @returns {boolean} whether a shadow mount already switched React Aria's global flag on */
export const isRacShadowSticky = () => page.racShadow;

/** Test helper: forget all page state. */
export function resetPageMode() {
  page.mode = null;
  page.count = 0;
  page.racShadow = false;
}

/** Register an element on the page. @param {'shadow'|'light'} wanted @returns {'shadow'|'light'} */
export function claimPageMode(wanted) {
  if (page.mode && page.mode !== wanted && page.count > 0) {
    console.warn(
      `[draqen-app] one mount mode per page: this page already mounts in ${page.mode} mode, ` +
        `ignoring ${wanted}. React Aria's shadow-DOM flag is global (see README, mount modes).`,
    );
    page.count += 1;
    return page.mode;
  }
  if (wanted === 'light' && page.racShadow) {
    console.warn(
      "[draqen-app] this page already enabled React Aria's shadow-DOM flag for an earlier " +
        'shadow-mode element and the flag cannot be undone. The light-mode element works, but ' +
        'React Aria keeps its shadow-aware focus and portal handling on (see README, mount modes).',
    );
  }
  if (wanted === 'shadow') page.racShadow = true;
  page.mode = wanted;
  page.count += 1;
  return wanted;
}

export function releasePageMode() {
  page.count = Math.max(0, page.count - 1);
  if (page.count === 0) page.mode = null;
}
