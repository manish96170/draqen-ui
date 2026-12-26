import { useT } from '@/platform/i18n/react.js';
import { chordLabels } from './chord.js';
import { useKeymap, useKeymapSnapshot } from './react.jsx';

/** Live region listing what can follow the keys typed so far; appears after the hint delay (300 ms). */
export function ChordHint() {
  const t = useT();
  const keymap = useKeymap();
  const { pending } = useKeymapSnapshot();
  const shown = pending?.hint ? pending : null;
  const typed = shown ? chordLabels(shown.steps.join(' '), keymap.platform).join(' ') : '';
  return (
    <div role="status" className="dq-chord-hint" data-dq-chord-hint hidden={!shown}>
      {shown ? (
        <>
          <span className="dq-chord-typed">{t('shell.chord.hint.label', { keys: typed })}</span>
          <ul className="dq-chord-list">
            {shown.completions.map((c) => (
              <li key={`${c.id}:${c.rest.join(' ')}`}>
                <kbd className="dq-kbd">{c.labels.join(' ')}</kbd>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

export default ChordHint;
