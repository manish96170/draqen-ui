// Mount-mode policy (ADR-016 section 5, confirmed by the cross-browser spike). No React here.
//   auto  = `embedded` attribute (or mode=embedded|fullscreen) AND attachShadow present -> shadow root (open)
//   else  -> light DOM (no shadow root; standalone PWA, Capacitor, Tauri default)
// An explicit `mount="shadow|light"` attribute overrides auto (shadow still needs attachShadow).
// The mode is fixed at first connect. `enableShadowDOM` (React Aria) is a page-global flag, so the
// page has ONE mount mode: a later element asking for another mode warns and uses the page's mode.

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

/** @type {{ mode: 'shadow' | 'light' | null, count: number }} */
const page = { mode: null, count: 0 };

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
  page.mode = wanted;
  page.count += 1;
  return wanted;
}

export function releasePageMode() {
  page.count = Math.max(0, page.count - 1);
  if (page.count === 0) page.mode = null;
}
