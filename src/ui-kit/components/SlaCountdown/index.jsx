import { useEffect, useRef, useState } from 'react';
import { useT, useFormat } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { VisuallyHidden } from '../../primitives/VisuallyHidden.jsx';
import { Icon } from '../Icon/index.jsx';
import css from './SlaCountdown.css?dq';

const ICON = {
  ok: 'clock',
  warning: 'clockDot',
  breached: 'clockAlert',
  paused: 'pause',
  met: 'check',
};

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

const AUTH = {
  running: 'ok',
  at_risk: 'warning',
  breached: 'breached',
  paused: 'paused',
  met: 'met',
  none: 'none',
};
const NAME = {
  ok: 'common.sla.on_track.label',
  warning: 'common.sla.at_risk.label',
  breached: 'common.sla.state_breached.label',
  paused: 'common.sla.paused.label',
  met: 'common.sla.met.label',
  none: 'common.sla.none.label',
};

/** The caller's authoritative state wins; otherwise it is derived from the minutes.
 * @param {string | undefined} state @param {number | null} minutes @param {boolean | undefined} paused @param {number} warnAt */
function deriveState(state, minutes, paused, warnAt) {
  if (state && state in AUTH) return AUTH[/** @type {keyof typeof AUTH} */ (state)];
  if (paused) return 'paused';
  if (minutes == null || !Number.isFinite(minutes)) return 'none';
  return minutes < 0 ? 'breached' : minutes < warnAt ? 'warning' : 'ok';
}

/** @param {ReturnType<typeof useT>} t @param {string} state */
function nameOf(t, state) {
  // i18n-key: common.sla.on_track.label, common.sla.at_risk.label, common.sla.state_breached.label, common.sla.paused.label, common.sla.met.label, common.sla.none.label
  return t(NAME[/** @type {keyof typeof NAME} */ (state)]);
}

/** One polite message when the state changes (never on the first render, never per tick). @param {string} state */
function useStateAnnouncement(state) {
  const t = useT();
  const prev = useRef(state);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (prev.current === state) return;
    prev.current = state;
    setMsg(
      t('common.sla.announce.label', { state: t(NAME[/** @type {keyof typeof NAME} */ (state)]) }),
    );
  }, [state, t]);
  return msg;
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

/** @param {string} state @param {number | null} minutes @param {(m: number) => string} duration @param {ReturnType<typeof useT>} t */
function describe(state, minutes, duration, t) {
  const has = minutes != null && Number.isFinite(minutes);
  if (state === 'breached')
    return has
      ? t('common.sla.breached.label', { duration: duration(minutes) })
      : nameOf(t, 'breached');
  if ((state === 'ok' || state === 'warning') && has)
    return t('common.sla.left.label', { duration: duration(minutes) });
  return nameOf(t, state);
}

/**
 * SLA countdown. Pass the policy's own `state` (`running|at_risk|breached|paused|met|none`, F15 `sla_state`) so the
 * display never disagrees with the server; `minutes` (negative = past due) only supplies the time. Without `state`
 * it is derived: `paused`, then `minutes` null = none, < 0 breached, under `warnAt` at risk. The state is the glyph
 * shape plus words, never colour alone. The countdown text itself is not live: one visually hidden polite
 * message is spoken when the state changes (F05), never per tick; callers re-render at a slow cadence.
 * @param {{ minutes?: number | null, state?: 'running' | 'at_risk' | 'breached' | 'paused' | 'met' | 'none',
 *   paused?: boolean, warnAt?: number, kind?: string, className?: string }} props
 */
export function SlaCountdown({
  minutes = null,
  state: given,
  paused,
  warnAt = 90,
  kind,
  className,
}) {
  useKitStyles('sla', css);
  const t = useT();
  const duration = useDuration();
  const state = deriveState(given, minutes, paused, warnAt);
  const message = useStateAnnouncement(state);
  return (
    <span className={cx('dq-sla', className)} data-state={state}>
      {state !== 'none' && <Glyph state={state} />}
      {kind && <span className="dq-sla__kind">{kind}</span>}
      <span className="dq-sla__text">{describe(state, minutes, duration, t)}</span>
      <VisuallyHidden role="status">{message}</VisuallyHidden>
    </span>
  );
}
