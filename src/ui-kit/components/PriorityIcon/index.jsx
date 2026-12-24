import { useId } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './PriorityIcon.css?dq';

const NAME_KEY = [
  'common.glyph.priority_none.label',
  'common.glyph.priority_urgent.label',
  'common.glyph.priority_high.label',
  'common.glyph.priority_medium.label',
  'common.glyph.priority_low.label',
];

/** Bars filled per level: high 3, medium 2, low 1. */
const FILLED = { 2: 3, 3: 2, 4: 1 };

/** Urgent: rounded square with the "!" cut out. @param {{ id: string }} props */
function Urgent({ id }) {
  return (
    <>
      <mask id={id}>
        <rect width="14" height="14" fill="white" />
        <path d="M7 4v3.5M7 9.6v.01" stroke="black" strokeWidth="1.6" strokeLinecap="round" />
      </mask>
      <rect x="1" y="1" width="12" height="12" rx="3" fill="currentColor" mask={`url(#${id})`} />
    </>
  );
}

/** @param {{ level: number }} props */
function Bars({ level }) {
  const on = FILLED[/** @type {keyof typeof FILLED} */ (level)];
  return [0, 1, 2].map((i) => (
    <rect
      key={i}
      x={2.4 + i * 3.8}
      y={9.6 - i * 3}
      width="2.4"
      height={2.4 + i * 3}
      rx="0.8"
      fill={i < on ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="0.9"
    />
  ));
}

function Dashes() {
  return (
    <path
      d="M2 7h2.5M5.8 7h2.5M9.5 7h2.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  );
}

/**
 * Priority glyph. `level` 0 none, 1 urgent, 2 high, 3 medium, 4 low; the shape encodes the level (urgent square with
 * "!", three/two/one filled bars with the rest outlined, none three dashes), colour is secondary. `label` is the name
 * read aloud (already translated); it defaults to the level name. `decorative` hides the glyph when the name is
 * printed next to it.
 * @param {{ level?: number, size?: 'sm' | 'md' | 'lg', label?: string, decorative?: boolean }} props
 */
export function PriorityIcon({ level = 0, size = 'md', label, decorative }) {
  useKitStyles('priority-icon', css);
  const t = useT();
  const id = `dq-prio-${useId().replace(/:/g, '')}`;
  const lv = Number.isInteger(level) && level >= 0 && level <= 4 ? level : 0;
  // i18n-key: common.glyph.priority_none.label
  const name = label ?? t(NAME_KEY[lv]);
  return (
    <svg
      className="dq-prio"
      data-level={lv}
      data-size={size}
      viewBox="0 0 14 14"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
    >
      {lv === 1 ? <Urgent id={id} /> : lv === 0 ? <Dashes /> : <Bars level={lv} />}
    </svg>
  );
}
