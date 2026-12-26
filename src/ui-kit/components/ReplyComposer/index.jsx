import { useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useDraftSend } from '../../primitives/use-draft-send.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { VisuallyHidden } from '../../primitives/VisuallyHidden.jsx';
import { Textarea } from '../Textarea/index.jsx';
import { VisibilitySwitch } from '../VisibilitySwitch/index.jsx';
import { mergeFields } from './merge.js';
import { ReplyBar } from './ReplyBar.jsx';
import css from './ReplyComposer.css?dq';

export { mergeFields };

/** @param {(k: string) => string} t @param {boolean} canInternal */
function modeOptions(t, canInternal) {
  const external = {
    id: 'external',
    icon: 'send',
    label: t('common.reply.mode_external.label'),
    hint: t('common.reply.external.hint'),
  };
  const internal = {
    id: 'internal',
    icon: 'lock',
    label: t('common.reply.mode_internal.label'),
    hint: t('common.comment.internal.hint'),
  };
  return canInternal ? [external, internal] : [external];
}

/** @param {string} text @param {string} block */
const appendBlock = (text, block) => `${text}${text && !text.endsWith('\n') ? '\n' : ''}${block}`;

/** Translate-my-reply preview: what the customer will read. @param {{ text: string, lang: string }} p */
function Preview({ text, lang }) {
  const t = useT();
  return (
    <div className="dq-reply__preview">
      <strong>{t('common.reply.preview.label', { language: lang })}</strong>
      <p>{text}</p>
    </div>
  );
}

/** Mode switch (when internal notes are allowed) and the From line. @param {{ mode: string, onMode: (m: string) => void, canInternal: boolean, fromLine?: string }} p */
function ReplyHead({ mode, onMode, canInternal, fromLine }) {
  const t = useT();
  const options = modeOptions(t, canInternal);
  return (
    <>
      {options.length > 1 && (
        <VisibilitySwitch
          label={t('common.reply.mode.label')}
          value={mode}
          onChange={onMode}
          options={options}
        />
      )}
      {mode !== 'internal' && fromLine && (
        <p className="dq-reply__from">{t('common.reply.from.label', { address: fromLine })}</p>
      )}
    </>
  );
}

/**
 * Draft and send of the composer. What the customer receives is computed in one place (`outgoing`: merge fields,
 * then the translation while the preview is on), and both the preview and the send use it, so they cannot differ.
 * The original-language text is not sent; `translation` carries the previewed text and its language.
 * @param {ReplyComposerProps} props @param {boolean} internal @param {boolean} preview
 */
function useOutgoing(props, internal, preview) {
  const t = useT();
  const { onSend, mergeContext = {}, translate } = props;
  const lang = props.translateLang ?? '';
  const wanted = Boolean(translate && !internal && preview);
  const outgoing = (/** @type {string} */ body) => {
    const merged = mergeFields(body, mergeContext);
    return wanted && translate ? { body: merged, translated: translate(merged) } : { body: merged };
  };
  const d = useDraftSend(
    (p) => {
      const out = outgoing(p.body);
      const translation =
        out.translated === undefined
          ? {}
          : { translation: { language: lang, text: out.translated } };
      return onSend({ ...p, body: out.body, internal, ...translation });
    },
    t('common.reply.sent.message'),
    props.inputRef,
    props.submitKey,
  );
  const shown = wanted ? (outgoing(d.text.trim()).translated ?? null) : null;
  return { d, shown, lang };
}

/**
 * Agent reply composer: external reply or internal note, canned responses (`Picker`), macros and send-and-set-status
 * (`Menu`), merge fields (`{{customer.name}}` from `mergeContext`) and a translate-my-reply preview. Store-free:
 * libraries arrive as props, `onSend({ body, internal, status? })` may be async (a rejection keeps the draft and
 * shows an error). `submitKey` selects Enter or Mod+Enter (the default); Shift+Enter inserts a line break and an
 * IME-confirming Enter does nothing. The
 * draft survives re-renders. The leader chord (`Mod+Shift+Space` then a letter) belongs to the app's keymap: the
 * kit never imports it, so `inputRef` focuses the field and `sendMenuOpen`/`onSendMenuOpenChange` let a keymap
 * action open the send-as menu. `canned` is `{ id, title, body, shortcut? }[]`, `macros` `{ id, name }[]`,
 * `sendOptions` `{ id, label, status }[]`.
 * @typedef {{ onSend: (m: { body: string, internal: boolean, status?: string }) => unknown,
 *   canned?: { id: string, title: string, body: string, shortcut?: string }[], macros?: { id: string, name: string }[],
 *   onMacro?: (m: { id: string, name: string }) => void, mergeContext?: Record<string, string>, fromLine?: string,
 *   canInternal?: boolean, sendOptions?: { id: string, label: string, status: string }[],
 *   translate?: (text: string) => string, translateLang?: string, inputRef?: import('react').RefObject<HTMLTextAreaElement | null>,
 *   sendMenuOpen?: boolean, onSendMenuOpenChange?: (open: boolean) => void, submitKey?: 'enter' | 'mod_enter' }} ReplyComposerProps
 * @param {ReplyComposerProps} props
 */
export function ReplyComposer(props) {
  useKitStyles('reply-composer', css);
  const { canned = [], mergeContext = {}, fromLine, canInternal = true } = props;
  const t = useT();
  const [mode, setMode] = useState('external');
  const [preview, setPreview] = useState(false);
  const internal = canInternal && mode === 'internal';
  const { d, shown, lang } = useOutgoing(props, internal, preview);
  const insert = (/** @type {string} */ id) => {
    const body = canned.find((x) => x.id === id)?.body;
    if (body) d.setText((x) => appendBlock(x, mergeFields(body, mergeContext)));
    d.field.current?.focus();
  };
  return (
    <section
      className="dq-reply"
      data-internal={internal ? '' : undefined}
      aria-label={t('common.reply.label')}
    >
      <ReplyHead mode={mode} onMode={setMode} canInternal={canInternal} fromLine={fromLine} />
      <Textarea
        ref={d.field}
        rows={5}
        aria-label={t('common.reply.body.label')}
        placeholder={t('common.reply.placeholder')}
        value={d.text}
        onChange={(e) => d.setText(e.target.value)}
        {...d.ime}
      />
      {shown !== null && <Preview text={shown} lang={lang} />}
      {d.failed && <p className="dq-reply__error">{t('common.reply.error.label')}</p>}
      <ReplyBar
        props={props}
        d={d}
        internal={internal}
        preview={preview}
        setPreview={setPreview}
        insert={insert}
      />
      <VisuallyHidden role="status">{d.said}</VisuallyHidden>
    </section>
  );
}
