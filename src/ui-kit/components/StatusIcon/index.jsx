import { useId } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './StatusIcon.css?dq';

const NAME_KEY = {
  triage: 'common.glyph.status_triage.label',
  backlog: 'common.glyph.status_backlog.label',
  unstarted: 'common.glyph.status_unstarted.label',
  started: 'common.glyph.status_started.label',
  completed: 'common.glyph.status_completed.label',
  canceled: 'common.glyph.status_canceled.label',
};

/** The six status categories, in workflow order. */
export const STATUS_CATEGORIES = Object.keys(NAME_KEY);

const CHECK = 'M4.3 7.2l1.9 1.9 3.5-3.7';
const CROSS = 'M4.8 4.8l4.4 4.4M9.2 4.8l-4.4 4.4';

/** Pie wedge from 12 o'clock, clockwise, for `p` in (0, 1). @param {number} p */
function pie(p) {
  if (p >= 1) return <circle cx="7" cy="7" r="3" fill="currentColor" />;
  if (p <= 0)
    return <path d="M7 7V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />;
  const a = p * 2 * Math.PI;
  const x = (7 + 3 * Math.sin(a)).toFixed(2);
  const y = (7 - 3 * Math.cos(a)).toFixed(2);
  return <path d={`M7 7V4A3 3 0 ${p > 0.5 ? 1 : 0} 1 ${x} ${y}Z`} fill="currentColor" />;
}

/** Filled disc with the mark cut out, so it keeps its shape in forced colours. @param {{ id: string, d: string }} props */
function Disc({ id, d }) {
  return (
    <>
      <mask id={id}>
        <rect width="14" height="14" fill="white" />
        <path
          d={d}
          stroke="black"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
      <circle cx="7" cy="7" r="6" fill="currentColor" mask={`url(#${id})`} />
    </>
  );
}

/** @param {{ category: string, progress: number, id: string }} props */
function Shape({ category, progress, id }) {
  if (category === 'completed') return <Disc id={id} d={CHECK} />;
  if (category === 'canceled') return <Disc id={id} d={CROSS} />;
  const dashed = category === 'backlog' || category === 'triage';
  return (
    <>
      <circle
        cx="7"
        cy="7"
        r="5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray={dashed ? '2 1.6' : undefined}
      />
      {category === 'started' && pie(progress)}
      {category === 'triage' && <circle cx="7" cy="7" r="1.8" fill="currentColor" />}
    </>
  );
}

/**
 * Status glyph. The shape encodes the category (colour is a second signal, never the only one). `progress` 0..1 fills
 * the `started` pie. `label` is the name read aloud (already translated, e.g. the workflow status name); it defaults
 * to the category name. `decorative` hides the glyph when the status name is printed next to it. `color` overrides the
 * category colour (any CSS colour that holds 3:1 on its surface).
 * @param {{ category?: string, progress?: number, size?: 'sm' | 'md' | 'lg', color?: string, label?: string,
 *   decorative?: boolean }} props
 */
export function StatusIcon({
  category = 'unstarted',
  progress = 0.5,
  size = 'md',
  color,
  label,
  decorative,
}) {
  useKitStyles('status-icon', css);
  const t = useT();
  const id = `dq-status-${useId().replace(/:/g, '')}`;
  const cat = category in NAME_KEY ? category : 'unstarted';
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  // i18n-key: common.glyph.status_triage.label
  const name = label ?? t(NAME_KEY[/** @type {keyof typeof NAME_KEY} */ (cat)]);
  return (
    <svg
      className="dq-status"
      data-category={cat}
      data-size={size}
      data-custom={color ? '' : undefined}
      style={
        color
          ? /** @type {import('react').CSSProperties} */ ({ '--dq-status-custom': color })
          : undefined
      }
      viewBox="0 0 14 14"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
    >
      <Shape category={cat} progress={p} id={id} />
    </svg>
  );
}
