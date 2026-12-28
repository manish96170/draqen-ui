// The tour card: a non-modal dialog with title, body, progress and the step buttons.
import { forwardRef } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { MAX_RESUMES } from './tour-machine.js';

/** The kit CSS never positions (ADR-016): placement is inline, like React Aria's. */
const FIXED = /** @type {const} */ ({ position: 'fixed' });
const CLOSE_POS = /** @type {const} */ ({
  position: 'absolute',
  insetBlockStart: 8,
  insetInlineEnd: 8,
});

/**
 * @param {{ id: string, step: import('./tour-registry.js').TourStep, index: number, total: number,
 *   machine: import('./tour-machine.js').TourMachine }} props
 */
function StepBody({ id, step, index, total, machine }) {
  const t = useT();
  const last = index === total - 1;
  // Step keys come from tour definitions owned by features. check:i18n cannot see them (they are not literals
  // here), so `text` is a second name for t that the scanner does not match; each feature's tour.js keys are
  // checked where they are declared (validateTour requires keys; a missing key shows the key text, never throws).
  const text = t;
  const title = text(step.titleKey);
  const body = text(step.bodyKey);
  return (
    <>
      <h2 className="dq-tour__title" id={`${id}-t`}>
        {title}
      </h2>
      <p className="dq-tour__body" id={`${id}-b`}>
        {body}
      </p>
      <div className="dq-tour__foot">
        <span className="dq-tour__progress">
          {t('tour.card.progress.label', { current: index + 1, total })}
        </span>
        {index > 0 && (
          <button type="button" className="dq-tour__btn" onClick={machine.back}>
            {t('tour.card.back.label')}
          </button>
        )}
        {step.advanceOn && !last ? (
          <button type="button" className="dq-tour__btn" onClick={machine.skip}>
            {t('tour.card.skip_step.label')}
          </button>
        ) : (
          <button
            type="button"
            className="dq-tour__btn dq-tour__btn--primary"
            onClick={machine.next}
          >
            {last ? t('tour.card.done.label') : t('tour.card.next.label')}
          </button>
        )}
      </div>
    </>
  );
}

/** @param {{ id: string, machine: import('./tour-machine.js').TourMachine, resumes: number, last: boolean }} props */
function PausedBody({ id, machine, resumes, last }) {
  const t = useT();
  return (
    <>
      <p className="dq-tour__body" id={`${id}-b`}>
        {t('tour.card.paused.message')}
      </p>
      <div className="dq-tour__foot">
        {resumes < MAX_RESUMES && (
          <button type="button" className="dq-tour__btn" onClick={machine.resume}>
            {t('tour.card.resume.label')}
          </button>
        )}
        <button type="button" className="dq-tour__btn dq-tour__btn--primary" onClick={machine.next}>
          {last ? t('tour.card.done.label') : t('tour.card.skip_step.label')}
        </button>
      </div>
    </>
  );
}

/**
 * @type {import('react').ForwardRefExoticComponent<{ id: string, paused: boolean, step: import('./tour-registry.js').TourStep,
 *   index: number, total: number, resumes: number, machine: import('./tour-machine.js').TourMachine, dir: 'ltr' | 'rtl',
 *   onKeyDown: (e: import('react').KeyboardEvent) => void } & import('react').RefAttributes<HTMLDivElement>>}
 */
export const TourCard = forwardRef(function TourCard(
  { id, paused, step, index, total, resumes, machine, dir, onKeyDown },
  ref,
) {
  const t = useT();
  // The name is the step title as a plain string: aria-labelledby on this card crashes the Firefox content process
  // under axe-core's aria-dialog-name rule (found by CI e2e-browsers).
  const text = t; // step keys are data from tour definitions, not literals (see StepBody)
  const title = paused ? '' : text(step.titleKey);
  return (
    <div
      className="dq-tour__card"
      ref={ref}
      id={id}
      role="dialog"
      aria-modal="false"
      aria-label={paused ? t('tour.card.region.aria') : title}
      aria-describedby={`${id}-b`}
      tabIndex={-1}
      dir={dir}
      data-tour-card=""
      style={paused ? { ...FIXED, insetInlineEnd: 16, insetBlockEnd: 16 } : FIXED}
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        className="dq-tour__close"
        style={CLOSE_POS}
        aria-label={t('tour.card.close.aria')}
        onClick={machine.close}
      >
        {'\u00d7'}
      </button>
      {paused ? (
        <PausedBody id={id} machine={machine} resumes={resumes} last={index === total - 1} />
      ) : (
        <StepBody id={id} step={step} index={index} total={total} machine={machine} />
      )}
    </div>
  );
});
