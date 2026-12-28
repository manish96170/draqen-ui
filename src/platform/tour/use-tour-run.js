// Hooks behind TourLayer: machine state, target lookup, target attributes and spotlight positioning.
import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { holeBox } from './tour-geometry.js';
import { createTourMachine, resolveSteps } from './tour-machine.js';
import { advanceOnce, waitForTarget } from './tour-targets.js';

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** @param {import('./tour-registry.js').TourDef} tour @param {unknown} ctx */
export function useTourMachine(tour, ctx) {
  const steps = useMemo(
    () => resolveSteps(tour.steps, ctx, (s, c) => s.when?.(c) ?? true),
    [tour, ctx],
  );
  const machine = useMemo(() => createTourMachine({ total: steps.length }), [steps]);
  const state = useSyncExternalStore(machine.subscribe, machine.getState, machine.getState);
  useEffect(() => machine.start(), [machine]);
  return { machine, state, step: steps[state.index] };
}

/**
 * Finds (or waits for) the target of the running step. A target that never appears skips an optional step and
 * pauses a required one.
 * @param {{ machine: import('./tour-machine.js').TourMachine, state: import('./tour-machine.js').TourState,
 *   step?: import('./tour-registry.js').TourStep }} run
 * @param {{ root: ParentNode, navigate?: (route: string) => void, waitMs?: number }} o
 */
export function useStepTarget({ machine, state, step }, { root, navigate, waitMs }) {
  const [target, setTarget] = useState(/** @type {HTMLElement | null} */ (null));
  const running = state.status === 'running';
  useEffect(() => {
    if (!running || !step) return undefined;
    const ac = new AbortController();
    setTarget(null);
    if (step.route) navigate?.(step.route);
    waitForTarget(root, step.target, { timeout: waitMs, signal: ac.signal }).then((el) => {
      if (ac.signal.aborted) return;
      if (el) setTarget(el);
      else if (step.optional) machine.next();
      else machine.pause();
    });
    return () => ac.abort();
  }, [running, step, root, machine, navigate, waitMs]);
  return target;
}

/**
 * While a step shows: describe the target by the card, scroll it into view, observe its action event.
 * @param {HTMLElement | null} target @param {import('./tour-registry.js').TourStep | undefined} step
 * @param {import('./tour-machine.js').TourMachine} machine @param {string} cardId
 */
export function useTargetAttrs(target, step, machine, cardId) {
  useEffect(() => {
    if (!target || !step) return undefined;
    const prev = target.getAttribute('aria-describedby');
    target.setAttribute('aria-describedby', [prev, cardId].filter(Boolean).join(' '));
    target.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior: reduced() ? 'auto' : 'smooth',
    });
    const stop = step.advanceOn
      ? advanceOnce(target, step.advanceOn.event, machine.next)
      : undefined;
    return () => {
      stop?.();
      if (prev === null) target.removeAttribute('aria-describedby');
      else target.setAttribute('aria-describedby', prev);
    };
  }, [target, step, machine, cardId]);
}

/**
 * Keeps the hole around the target and the card next to it while anything moves or resizes.
 * @param {HTMLElement | null} target @param {import('./tour-registry.js').TourStep | undefined} step
 * @param {import('react').RefObject<HTMLElement | null>} card @param {import('react').RefObject<HTMLElement | null>} hole
 */
export function useSpotlight(target, step, card, hole) {
  useEffect(() => {
    const c = card.current;
    const h = hole.current;
    if (!target || !step || !c || !h) return undefined;
    const pad = step.padding ?? 6;
    const update = () => {
      const b = holeBox(target.getBoundingClientRect(), { shape: step.shape, padding: pad });
      Object.assign(h.style, {
        left: `${b.left}px`,
        top: `${b.top}px`,
        width: `${b.width}px`,
        height: `${b.height}px`,
        borderRadius: b.radius,
      });
      computePosition(target, c, {
        strategy: 'fixed',
        placement: 'bottom-start',
        middleware: [offset(pad + 8), flip(), shift({ padding: 8 })],
      }).then(({ x, y }) => Object.assign(c.style, { left: `${x}px`, top: `${y}px` }));
    };
    return autoUpdate(target, c, update);
  }, [target, step, card, hole]);
}
