import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './StatTile.css?dq';

/**
 * KPI tile: label, big value, optional hint. `tone` tints the value only; put the meaning in `hint` text.
 * @param {{ label: string, value: import('react').ReactNode, hint?: import('react').ReactNode,
 *   tone?: 'neutral' | 'success' | 'warning' | 'danger', className?: string }} props
 */
export function StatTile({ label, value, hint, tone = 'neutral', className }) {
  useKitStyles('stat-tile', css);
  return (
    <div className={cx('dq-stat', className)} data-tone={tone}>
      <span className="dq-stat__label">{label}</span>
      <span className="dq-stat__value">{value}</span>
      {hint && <span className="dq-stat__hint">{hint}</span>}
    </div>
  );
}
