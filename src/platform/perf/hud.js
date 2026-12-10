// Debug HUD (F26 9.14): FPS, the last long task, live INP, long-task count and telemetry queue size. Plain DOM
// (no React) and lazy: it loads only for `<draqen-app debug>`. Positioned from script because component CSS
// never positions (ADR-016); inline CSSOM properties need no CSP allowance.
import { installStyles } from '@/platform/shell/styles.js';
import hudCss from './hud.css?dq';

/** The INP "good" threshold from perf-budget.json (`interaction.inpMs`). */
const INP_BAD_MS = 100;
const FLASH_MS = 400;

/** @param {Document} doc */
function buildHud(doc) {
  const el = doc.createElement('div');
  el.className = 'dq-hud';
  el.setAttribute('data-dq-hud', '');
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Debug HUD');
  Object.assign(el.style, {
    position: 'fixed',
    insetBlockEnd: '8px',
    insetInlineEnd: '8px',
    zIndex: '2147483000',
  });
  /** @type {Record<string, HTMLElement>} */
  const items = {};
  for (const k of ['fps', 'inp', 'long', 'queue', 'route']) {
    const s = doc.createElement('span');
    s.className = 'dq-hud__item';
    s.setAttribute('data-hud', k);
    items[k] = el.appendChild(s);
  }
  items.fps.textContent = 'FPS -';
  return { el, items };
}

/** Counts frames and calls `onSecond(fps)` once a second. @param {{ raf: (fn: (t: number) => void) => number, caf: (id: number) => void, now: () => number }} o @param {(fps: number) => void} onSecond @returns {() => void} stop */
function fpsLoop({ raf, caf, now }, onSecond) {
  let frames = 0;
  let last = now();
  let id = 0;
  const tick = (/** @type {number} */ t) => {
    frames += 1;
    if (t - last >= 1000) {
      onSecond(Math.round((frames * 1000) / (t - last)));
      frames = 0;
      last = t;
    }
    id = raf(tick);
  };
  id = raf(tick);
  return () => caf(id);
}

/** The text of the HUD items and the long-task flash. @param {HTMLElement} el @param {Record<string, HTMLElement>} items @param {{ perf: import('./collectors.js').Perf, telemetry?: { stats: { queued: number } } | null, getRoute: () => string | null | undefined }} o */
function readout(el, items, { perf, telemetry, getRoute }) {
  let long = 0;
  let timer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
  return {
    countLong: () => void (long += 1),
    paint() {
      const inp = perf.snapshot().inp;
      items.inp.textContent = `INP ${Math.round(inp)} ms`;
      items.inp.toggleAttribute('data-bad', inp > INP_BAD_MS);
      items.long.textContent = `LT ${long}`;
      items.queue.textContent = `Q ${telemetry?.stats.queued ?? 0}`;
      items.route.textContent = getRoute() ?? 'none';
    },
    flash() {
      el.setAttribute('data-flash', '');
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => el.removeAttribute('data-flash'), FLASH_MS);
    },
    clear: () => void (timer && clearTimeout(timer)),
  };
}

/**
 * @param {{ rootEl: HTMLElement, styleTarget: ShadowRoot | HTMLElement, mount: 'shadow' | 'light', nonce?: string,
 *   perf: import('./collectors.js').Perf, telemetry?: import('@/platform/telemetry/telemetry.js').Telemetry | null,
 *   getRoute: () => string | null | undefined, now?: () => number,
 *   raf?: (fn: (t: number) => void) => number, caf?: (id: number) => void }} o
 * @returns {() => void} dispose
 */
export function startHud({
  rootEl,
  styleTarget,
  mount,
  nonce,
  perf,
  telemetry,
  getRoute,
  now = () => performance.now(),
  raf = (fn) => requestAnimationFrame(fn),
  caf = (id) => cancelAnimationFrame(id),
}) {
  const removeStyles = installStyles({
    target: styleTarget,
    id: 'hud',
    variants: hudCss,
    mount,
    nonce,
  });
  const { el, items } = buildHud(rootEl.ownerDocument);
  rootEl.append(el);
  const { paint, flash, clear, countLong } = readout(el, items, { perf, telemetry, getRoute });
  const off = perf.on((s) => {
    if (s.type === 'longtask') countLong();
    if (s.type === 'longtask' || s.type === 'loaf') flash();
    if (s.type === 'inp' || s.type === 'longtask') paint();
  });
  paint();
  const stop = fpsLoop({ raf, caf, now }, (fps) => {
    items.fps.textContent = `FPS ${fps}`;
    paint();
  });
  return () => {
    stop();
    off();
    clear();
    el.remove();
    removeStyles();
  };
}
