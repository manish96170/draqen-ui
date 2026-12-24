import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Skeleton.css?dq';

/**
 * Loading placeholder, hidden from assistive tech (the loading state is announced by the region that owns it).
 * The shimmer stops under reduced motion.
 * @param {{ width?: string | number, height?: string | number, circle?: boolean, lines?: number }} props
 */
export function Skeleton({ width = '100%', height = 12, circle, lines = 1 }) {
  useKitStyles('skeleton', css);
  return (
    <span className="dq-skeleton-wrap" aria-hidden="true">
      {Array.from({ length: Math.max(1, lines) }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholder lines
          key={i}
          className="dq-skeleton"
          data-circle={circle ? '' : undefined}
          style={{ width: lines > 1 && i === lines - 1 ? '60%' : width, height }}
        />
      ))}
    </span>
  );
}
