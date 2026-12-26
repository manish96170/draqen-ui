import { useRef, useState } from 'react';
import { useImeSafeEnter } from '../ime/use-ime-safe-enter.js';

/**
 * Draft state and sending of a composer. The text lives here, so a parent re-render never loses it; it is cleared
 * only after `send({ body, ...extra })` resolves, and only if the user has not typed more meanwhile. A rejected
 * send keeps the text and sets `failed`. After a send, focus returns to the field (the send button is disabled
 * then) and `said` holds `posted` for a polite live region. `ime` handles the selected submit shortcut; Shift+Enter
 * remains a line break and an Enter that confirms an IME candidate does nothing.
 * @param {(payload: { body: string } & Record<string, any>) => unknown} send
 * @param {string} posted translated text announced after a successful send
 * @param {import('react').RefObject<HTMLTextAreaElement | null>} [ref] field ref, when the parent needs it too
 * @param {'enter' | 'mod_enter'} [submitKey] requested shortcut; defaults to Mod+Enter
 */
export function useDraftSend(send, posted, ref, submitKey = 'mod_enter') {
  const own = useRef(/** @type {HTMLTextAreaElement | null} */ (null));
  const field = ref ?? own;
  const [text, setText] = useState('');
  const [state, setState] = useState({ busy: false, failed: false, said: '' });
  const running = useRef(false);
  const latest = useRef({ send, text, posted });
  latest.current = { send, text, posted };
  const submit = async (/** @type {Record<string, unknown>} */ extra = {}) => {
    const sent = latest.current.text;
    if (!sent.trim() || running.current) return false;
    running.current = true;
    setState({ busy: true, failed: false, said: '' });
    try {
      await latest.current.send({ body: sent.trim(), ...extra });
      setText((now) => (now === sent ? '' : now));
      setState({ busy: false, failed: false, said: latest.current.posted });
      field.current?.focus();
      return true;
    } catch {
      setState({ busy: false, failed: true, said: '' });
      return false;
    } finally {
      running.current = false;
    }
  };
  const ime = useImeSafeEnter((e) => {
    if (e.altKey || (submitKey !== 'enter' && !(e.metaKey || e.ctrlKey))) return;
    e.preventDefault();
    submit();
  });
  return { text, setText, ...state, field, submit, ime, empty: !text.trim() };
}
