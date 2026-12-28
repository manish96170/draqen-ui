// Spotlight, card and announcer for one running tour. Renders inside the app layer root (`position: fixed`), never
// into `document`. Non-modal: no focus trap, so action steps stay operable. Positioning is @floating-ui/dom.
import { Component, useEffect, useId, useRef } from 'react';
import { useLocale, useT } from '@/platform/i18n/react.js';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import css from './Tour.css?dq';
import { TourCard } from './TourCard.jsx';
import { useSpotlight, useStepTarget, useTargetAttrs, useTourMachine } from './use-tour-run.js';

/** The kit CSS never positions (ADR-016): placement is inline, like React Aria's. */
const FIXED = /** @type {const} */ ({ position: 'fixed' });
const ROOT_POS = /** @type {const} */ ({ position: 'fixed', inset: 0 });
const LIVE_POS = /** @type {const} */ ({ position: 'absolute' });

/** An error in the tour stops the tour; the app never sees it. */
export class TourBoundary extends Component {
  /** @param {{ onError: () => void, children?: import('react').ReactNode }} props */
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Focus moves to the card only on an explicit start (once, when the card first shows) and returns to where it was
 * when the tour ends.
 * @param {ParentNode} root @param {boolean} focusCard @param {boolean} cardShown
 * @param {import('react').RefObject<HTMLElement | null>} card
 */
function useCardFocus(root, focusCard, cardShown, card) {
  useEffect(() => {
    const before = /** @type {any} */ (root).activeElement ?? document.activeElement;
    return () => {
      if (before instanceof HTMLElement && before.isConnected)
        before.focus({ preventScroll: true });
    };
  }, [root]);
  const done = useRef(false);
  useEffect(() => {
    if (!focusCard || !cardShown || done.current) return;
    done.current = true;
    card.current?.focus();
  }, [focusCard, cardShown, card]);
}

/** Polite "Step 2 of 5: title" announcement while a step shows.
 * @param {boolean} shown @param {import('./tour-registry.js').TourStep | undefined} step
 * @param {{ index: number, total: number }} pos */
function useAnnounce(shown, step, pos) {
  const { index, total } = pos;
  const t = useT();
  if (!shown || !step) return '';
  const text = t; // second name for t: step keys are data owned by features, not literals (see TourCard)
  const title = text(step.titleKey);
  return t('tour.card.announce.message', { current: index + 1, total, title });
}

/** @param {import('./tour-machine.js').TourStatus} status @param {(how: 'completed' | 'dismissed') => void} onFinish */
function useFinish(status, onFinish) {
  useEffect(() => {
    if (status === 'done') onFinish('completed');
    else if (status === 'dismissed') onFinish('dismissed');
  }, [status, onFinish]);
}

/** @param {import('./tour-machine.js').TourMachine} machine @param {'ltr' | 'rtl'} dir */
function cardKeys(machine, dir) {
  const fwd = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  return (/** @type {import('react').KeyboardEvent} */ e) => {
    if (e.nativeEvent.isComposing) return;
    const own = e.target === e.currentTarget;
    if (e.key === 'Escape') machine.close();
    else if (own && e.key === fwd) machine.next();
    else if (own && e.key === back) machine.back();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
}

/**
 * @param {{ tour: import('./tour-registry.js').TourDef, root: ParentNode, ctx?: unknown, focusCard?: boolean,
 *   navigate?: (route: string) => void, waitMs?: number, onFinish: (how: 'completed' | 'dismissed') => void }} props
 */
export function TourLayer({ tour, root, ctx, focusCard = false, navigate, waitMs, onFinish }) {
  useInstallStyles('tour', css);
  const { dir } = useLocale();
  const run = useTourMachine(tour, ctx);
  const { machine, state, step } = run;
  const target = useStepTarget(run, { root, navigate, waitMs });
  const card = useRef(/** @type {HTMLDivElement | null} */ (null));
  const hole = useRef(/** @type {HTMLDivElement | null} */ (null));
  const cardId = useId();
  const paused = state.status === 'paused';
  useTargetAttrs(state.status === 'running' ? target : null, step, machine, cardId);
  useSpotlight(target, step, card, hole);
  useCardFocus(root, focusCard, Boolean(target) || paused, card);
  const announce = useAnnounce(state.status === 'running' && Boolean(target), step, state);
  useFinish(state.status, onFinish);

  if (!step || state.status === 'done' || state.status === 'dismissed') return null;
  return (
    <div className="dq-tour" data-dq-tour="" dir={dir} style={ROOT_POS}>
      <div
        className="dq-tour__live"
        style={LIVE_POS}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announce}
      </div>
      {target && !paused && <div className="dq-tour__hole" ref={hole} style={FIXED} />}
      {(target || paused) && (
        <TourCard
          ref={card}
          id={cardId}
          paused={paused}
          step={step}
          index={state.index}
          total={state.total}
          resumes={state.resumes}
          machine={machine}
          dir={dir}
          onKeyDown={cardKeys(machine, dir)}
        />
      )}
    </div>
  );
}
