import { ProgressBar as AriaProgressBar } from 'react-aria-components';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './ProgressBar.css?dq';

/**
 * Determinate (`value` 0-100) or indeterminate (no value) progress. `label` is required (already translated).
 * @param {{ value?: number, label: string, tone?: 'accent' | 'success' | 'danger' }} props
 */
export function ProgressBar({ value, label, tone = 'accent' }) {
  useKitStyles('progressbar', css);
  const indeterminate = value == null;
  return (
    <AriaProgressBar
      className="dq-progress"
      data-tone={tone}
      aria-label={label}
      value={indeterminate ? undefined : value}
      isIndeterminate={indeterminate}
    >
      {({ percentage }) => (
        <span
          className="dq-progress__bar"
          data-indeterminate={indeterminate ? '' : undefined}
          style={indeterminate ? undefined : { width: `${percentage}%` }}
        />
      )}
    </AriaProgressBar>
  );
}
