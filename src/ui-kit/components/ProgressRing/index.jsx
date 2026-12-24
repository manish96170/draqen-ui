import { useFormat } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './ProgressRing.css?dq';

/**
 * Circular progress, `value` 0..100, with a number in the middle (shape and number carry the meaning, `tone` is
 * secondary). `label` names it (already translated). `children` replaces the centre text; `valueText` replaces the
 * spoken value (default: the localised percentage).
 * @param {{ value: number, label: string, tone?: 'accent' | 'success' | 'warning' | 'danger', size?: 'sm' | 'md' | 'lg',
 *   valueText?: string, className?: string, children?: import('react').ReactNode }} props
 */
export function ProgressRing({
  value,
  label,
  tone = 'accent',
  size = 'md',
  valueText,
  className,
  children,
}) {
  useKitStyles('progress-ring', css);
  const fmt = useFormat();
  const v = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  const pct = fmt.percent(Math.round(v) / 100);
  return (
    <div
      className={cx('dq-ring', className)}
      data-tone={tone}
      data-size={size}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-valuetext={valueText ?? pct}
    >
      <svg className="dq-ring__svg" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle className="dq-ring__track" cx="18" cy="18" r="15.5" />
        <circle
          className="dq-ring__bar"
          cx="18"
          cy="18"
          r="15.5"
          pathLength="100"
          strokeDasharray={`${v} ${100 - v}`}
          transform="rotate(-90 18 18)"
        />
      </svg>
      <span className="dq-ring__text">{children ?? pct}</span>
    </div>
  );
}
