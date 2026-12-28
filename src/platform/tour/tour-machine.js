// Pure tour state machine (no DOM, no React). Steps whose `when` predicate is false are dropped before the
// tour starts, so the progress count is the true count.

/**
 * @typedef {'idle' | 'running' | 'paused' | 'done' | 'dismissed'} TourStatus
 * @typedef {{ status: TourStatus, index: number, total: number, resumes: number }} TourState
 * @typedef {{ getState(): TourState, subscribe(fn: (s: TourState) => void): () => void, start(): void,
 *   next(): void, back(): void, skip(): void, pause(): void, resume(): void, close(): void }} TourMachine
 */

/**
 * @template S
 * @param {S[]} steps
 * @param {unknown} [ctx]
 * @param {(step: S, ctx: unknown) => boolean} [when]
 * @returns {S[]}
 */
export function resolveSteps(steps, ctx, when) {
  return when ? steps.filter((s) => when(s, ctx)) : [...steps];
}

/** Resumes allowed on one step whose anchor is still missing; after that only Next and Skip remain. */
export const MAX_RESUMES = 2;

/** @param {{ total: number }} o @returns {TourMachine} */
export function createTourMachine({ total }) {
  /** @type {TourState} */
  let state = { status: 'idle', index: 0, total, resumes: 0 };
  /** @type {Set<(s: TourState) => void>} */
  const subs = new Set();
  /** @param {Partial<TourState>} patch */
  const set = (patch) => {
    const next = { ...state, ...patch };
    if (next.index !== state.index) next.resumes = 0;
    if (next.status === state.status && next.index === state.index) return;
    state = next;
    for (const fn of [...subs]) fn(state);
  };
  const live = () => state.status === 'running' || state.status === 'paused';
  const next = () => {
    if (!live()) return;
    if (state.index >= total - 1) set({ status: 'done' });
    else set({ status: 'running', index: state.index + 1 });
  };
  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    start() {
      if (state.status === 'idle')
        set(total > 0 ? { status: 'running', index: 0 } : { status: 'done' });
    },
    next,
    back() {
      if (live() && state.index > 0) set({ status: 'running', index: state.index - 1 });
    },
    skip: next,
    pause() {
      if (state.status === 'running') set({ status: 'paused' });
    },
    resume() {
      if (state.status === 'paused' && state.resumes < MAX_RESUMES)
        set({ status: 'running', resumes: state.resumes + 1 });
    },
    close() {
      if (live()) set({ status: 'dismissed' });
    },
  };
}
