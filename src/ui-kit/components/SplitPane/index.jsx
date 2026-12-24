import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './SplitPane.css?dq';

/**
 * Main content with a side pane (a live preview, details) beside it. When the pane is narrower than the phone
 * width (40rem) the side pane stacks under the main content. `sideWidth` is a CSS length or a number of px.
 * `sideLabel` (translated) names the `aside` landmark. The widths are fixed; there is no draggable divider.
 * @typedef {{ side: import('react').ReactNode, sideWidth?: number | string, sideLabel?: string, className?: string,
 *   children?: import('react').ReactNode }} SplitPaneProps
 * @param {SplitPaneProps} props
 */
export function SplitPane({ side, sideWidth = 340, sideLabel, className, children }) {
  useKitStyles('splitpane', css);
  const t = useT();
  const width = typeof sideWidth === 'number' ? `${sideWidth}px` : sideWidth;
  return (
    <div className={cx('dq-split', className)}>
      <div
        className="dq-split__grid"
        style={/** @type {import('react').CSSProperties} */ ({ '--dq-split-side': width })}
      >
        <div className="dq-split__main">{children}</div>
        <aside className="dq-split__side" aria-label={sideLabel ?? t('common.split.side.label')}>
          {side}
        </aside>
      </div>
    </div>
  );
}
