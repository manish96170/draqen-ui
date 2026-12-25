import { useT } from '@/platform/i18n/react.js';
import { Skeleton } from '@/ui-kit/components/Skeleton/index.jsx';
import { VisuallyHidden } from '@/ui-kit/primitives/VisuallyHidden.jsx';

/** @type {import('react').CSSProperties} */
const row = { display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 };

/** The one "Loading" announcement of a skeleton screen; the bars themselves are hidden from assistive tech.
 * @param {{ children?: import('react').ReactNode }} props */
function Busy({ children }) {
  const t = useT();
  return (
    <div role="status" aria-busy="true" style={{ minWidth: 0 }}>
      <VisuallyHidden>{t('common.list.loading.label')}</VisuallyHidden>
      {children}
    </div>
  );
}

/** Placeholder of a page that loads for the first time: a heading and `rows` rows of the real row height. @param {{ rows?: number }} props */
export function PageSkeleton({ rows = 6 }) {
  return (
    <Busy>
      <div style={{ display: 'grid', gap: 16 }}>
        <Skeleton width="40%" height={24} />
        {Array.from({ length: rows }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholder rows
          <Skeleton key={i} height="var(--dq-row-h)" />
        ))}
      </div>
    </Busy>
  );
}

/** Reserves the height of the phone bottom bar while its chunk loads, so the page does not jump. */
export function TabBarSkeleton() {
  return (
    <div style={{ ...row, minHeight: 'max(3rem, var(--dq-hit-min))', padding: '0 16px', gap: 24 }}>
      {Array.from({ length: 4 }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholder tabs
        <Skeleton key={i} height={20} />
      ))}
    </div>
  );
}

/**
 * The frame while a layout chunk loads: the grid of the real frame (top bar, sidebar on staff, content), so the page
 * does not move when it arrives. Motion stops under reduced motion (kit Skeleton).
 * @param {{ variant?: 'staff' | 'customer' }} props
 */
export function ShellSkeleton({ variant = 'staff' }) {
  const staff = variant === 'staff';
  /** @type {import('react').CSSProperties} */
  const grid = staff
    ? {}
    : { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateAreas: "'header' 'main'" };
  return (
    <div className="dq-app" data-dq-shell data-dq-skeleton="" style={grid}>
      <div data-dq-slot="header">
        <Skeleton width={160} height={20} />
      </div>
      {staff ? (
        <div data-dq-slot="sidebar">
          <Skeleton lines={6} height={20} />
        </div>
      ) : null}
      <div data-dq-slot="main">
        <PageSkeleton />
      </div>
    </div>
  );
}
