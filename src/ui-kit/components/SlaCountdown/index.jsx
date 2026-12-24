import { useT, useFormat } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import css from './SlaCountdown.css?dq';

const ICON = { ok: 'clock', warning: 'clockDot', breached: 'clockAlert', paused: 'pause' };

/** Largest two units of `minutes`, formatted for the locale ("2h 10m"). Callers re-render to update it. */
function useDuration() {
  const fmt = useFormat();
  /** @param {number} unit @param {string} name */
  const part = (unit, name) =>
    fmt.number(unit, { style: 'unit', unit: name, unitDisplay: 'narrow' });
  return (/** @type {number} */ minutes) => {
    const total = Math.round(Math.abs(minutes));
    const days = Math.floor(total / 1440);
    const hours = Math.floor((total % 1440) / 60);
    const mins = total % 60;
    if (days) return hours ? `${part(days, 'day')} ${part(hours, 'hour')}` : part(days, 'day');
    if (hours) return mins ? `${part(hours, 'hour')} ${part(mins, 'minute')}` : part(hours, 'hour');
    return part(mins, 'minute');
  };
}

/** @param {{ state: string }} props */
function Glyph({ state }) {
  const t = useT();
  // ok and warning share the "time left" words, so the glyph carries the state name; the others say it in the text.
  const title =
    state === 'ok'
      ? t('common.sla.on_track.label')
      : state === 'warning'
        ? t('common.sla.at_risk.label')
        : undefined;
  return (
    <Icon
      name={ICON[/** @type {keyof typeof ICON} */ (state)]}
      size={14}
      title={title}
      className="dq-sla__icon"
    />
  );
}

/**
 * SLA countdown. `minutes` < 0 is breached, `null` is no SLA, `paused` wins over both. The state is the glyph shape
 * plus words, never colour alone. `warnAt` (minutes left) switches to the at-risk state. `kind` is the translated
 * target name ("First response"). The text is static for the minutes it is given and has no live region: a ticking
 * countdown must not be announced every tick, so callers re-render it at a slow cadence without `aria-live`.
 * @param {{ minutes: number | null, paused?: boolean, warnAt?: number, kind?: string, className?: string }} props
 */
export function SlaCountdown({ minutes, paused, warnAt = 90, kind, className }) {
  useKitStyles('sla', css);
  const t = useT();
  const duration = useDuration();
  if (minutes == null || !Number.isFinite(minutes)) {
    return (
      <span className={cx('dq-sla', className)} data-state="none">
        {t('common.sla.none.label')}
      </span>
    );
  }
  const state = paused ? 'paused' : minutes < 0 ? 'breached' : minutes < warnAt ? 'warning' : 'ok';
  const text =
    state === 'paused'
      ? t('common.sla.paused.label')
      : state === 'breached'
        ? t('common.sla.breached.label', { duration: duration(minutes) })
        : t('common.sla.left.label', { duration: duration(minutes) });
  return (
    <span className={cx('dq-sla', className)} data-state={state}>
      <Glyph state={state} />
      {kind && <span className="dq-sla__kind">{kind}</span>}
      <span className="dq-sla__text">{text}</span>
    </span>
  );
}
