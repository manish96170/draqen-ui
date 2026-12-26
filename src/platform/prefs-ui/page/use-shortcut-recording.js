import { useEffect, useRef, useState } from 'react';
import { stepFromEvent } from '@/platform/keymap/chord.js';

/** Records a sequence until a one-second pause; Escape cancels. @param {import('@/platform/keymap/keymap.js').Keymap} keymap @param {(id: string, chord: string) => void} done */
export function useShortcutRecording(keymap, done) {
  const [recording, setRecording] = useState('');
  const finish = useRef(done);
  finish.current = done;
  const cleanup = useRef(/** @type {() => void} */ (() => {}));
  useEffect(() => () => cleanup.current(), []);
  /** @param {string} id @param {HTMLElement} button */
  const start = (id, button) => {
    cleanup.current();
    let steps = /** @type {string[]} */ ([]);
    /** @type {ReturnType<typeof setTimeout> | undefined} */ let timer;
    const stop = keymap.capture((event) => {
      if (event.key === 'Escape') return end(false);
      const step = stepFromEvent(event, keymap.platform);
      if (!step || event.repeat) return;
      steps = [...steps, step];
      clearTimeout(timer);
      timer = setTimeout(() => end(true), 1000);
    });
    const end = (/** @type {boolean} */ save) => {
      cleanup.current();
      setRecording('');
      button.focus();
      if (save && steps.length) finish.current(id, steps.join(' '));
    };
    cleanup.current = () => {
      clearTimeout(timer);
      stop();
    };
    setRecording(id);
  };
  return { recording, start };
}
