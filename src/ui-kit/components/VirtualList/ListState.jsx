import { useT } from '@/platform/i18n/react.js';
import { VisuallyHidden } from '../../primitives/VisuallyHidden.jsx';
import { Skeleton } from '../Skeleton/index.jsx';

/**
 * Empty text or loading skeleton rows (same height as real rows, so nothing shifts when data arrives).
 * @param {{ kind: 'empty' | 'loading', rows: number, height: number, text: import('react').ReactNode,
 *   custom?: (kind: 'empty' | 'loading', rows: number) => import('react').ReactNode }} p
 */
export function ListState({ kind, rows, height, text, custom }) {
  const t = useT();
  if (custom) return custom(kind, rows);
  if (kind === 'empty') return <p className="dq-vl__empty">{text}</p>;
  return (
    <div role="status" aria-busy="true">
      <VisuallyHidden>{t('common.list.loading.label')}</VisuallyHidden>
      {Array.from({ length: rows }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholder rows
        <div key={i} className="dq-vl__skeleton" style={{ height }}>
          <Skeleton width="60%" height="0.75em" />
        </div>
      ))}
    </div>
  );
}
