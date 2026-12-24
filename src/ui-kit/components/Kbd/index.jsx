import { VisuallyHidden } from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { shortcutLabels } from '../../primitives/shortcut.js';
import css from './Kbd.css?dq';

/** @param {string[]} labels */
const keys = (labels) =>
  labels.map((label, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a chord can repeat a key, the order is fixed
    <kbd key={i} className="dq-kbd">
      {label}
    </kbd>
  ));

/** Keys read aloud once ("Shortcut: ⌘K") while the glyphs stay hidden from the reader. @param {{ labels: string[] }} props */
function SpokenKeys({ labels }) {
  const t = useT();
  return (
    <>
      <VisuallyHidden>{t('a11y.shortcut.aria', { keys: labels.join(' ') })}</VisuallyHidden>
      <span className="dq-kbdgroup" aria-hidden="true">
        {keys(labels)}
      </span>
    </>
  );
}

/**
 * Keyboard hint. `keys` is a chord string ("Mod+K", "g i"); Mod becomes the command key on macOS.
 * `decorative` hides it from assistive tech (use it inside a control that already carries aria-keyshortcuts).
 * @param {{ keys: string, decorative?: boolean }} props
 */
export function Kbd({ keys: chord, decorative }) {
  useKitStyles('kbd', css);
  const labels = shortcutLabels(chord);
  if (decorative)
    return (
      <span className="dq-kbdgroup" aria-hidden="true">
        {keys(labels)}
      </span>
    );
  return (
    <span className="dq-kbdwrap">
      <SpokenKeys labels={labels} />
    </span>
  );
}
