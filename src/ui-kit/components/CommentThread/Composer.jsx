import { useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useDraftSend } from '../../primitives/use-draft-send.js';
import { VisuallyHidden } from '../../primitives/VisuallyHidden.jsx';
import { Button } from '../Button/index.jsx';
import { Textarea } from '../Textarea/index.jsx';
import { VisibilitySwitch } from '../VisibilitySwitch/index.jsx';

/** @param {(k: string) => string} t @param {boolean} canInternal @param {boolean} customerFacing */
function visibilityOptions(t, canInternal, customerFacing) {
  const all = [
    {
      id: 'external',
      icon: 'user',
      label: t('common.comment.external.label'),
      hint: t('common.comment.external.hint'),
    },
    {
      id: 'internal',
      icon: 'lock',
      label: t('common.comment.internal.label'),
      hint: t('common.comment.internal.hint'),
    },
  ];
  return all.filter((o) => (o.id === 'internal' ? canInternal : customerFacing));
}

/**
 * Composer of the thread: visibility switch (only when there is a choice), text box, send button.
 * @param {{ onSubmit: (c: { body: string, internal: boolean }) => unknown, canInternal: boolean, customerFacing: boolean,
 *   defaultVisibility?: string, onVisibilityChange?: (v: any) => void, fieldRef: import('react').RefObject<HTMLTextAreaElement | null>, submitKey?: 'enter' | 'mod_enter' }} p
 */
export function Composer(p) {
  const { onSubmit, canInternal, customerFacing, defaultVisibility, fieldRef } = p;
  const t = useT();
  const options = visibilityOptions(t, canInternal, customerFacing);
  const [mode, setMode] = useState(defaultVisibility ?? 'internal');
  const visibility = options.some((o) => o.id === mode) ? mode : (options[0]?.id ?? 'external');
  const internal = visibility === 'internal';
  const d = useDraftSend(
    (p) => onSubmit({ body: p.body, internal }),
    t('common.comment.posted.message'),
    fieldRef,
    p.submitKey,
  );
  return (
    <div className="dq-ct__composer" data-internal={internal ? '' : undefined}>
      {options.length > 1 && (
        <VisibilitySwitch
          label={t('common.comment.visibility.label')}
          value={visibility}
          onChange={(v) => {
            setMode(v);
            p.onVisibilityChange?.(v);
          }}
          options={options}
        />
      )}
      <Textarea
        ref={d.field}
        rows={3}
        aria-label={t('common.comment.composer.label')}
        placeholder={t('common.comment.composer.placeholder')}
        value={d.text}
        onChange={(e) => d.setText(e.target.value)}
        {...d.ime}
      />
      {d.failed && <p className="dq-ct__error">{t('common.comment.error.label')}</p>}
      <div className="dq-ct__send">
        <Button
          variant="primary"
          shortcut={p.submitKey === 'enter' ? 'Enter' : 'Mod+Enter'}
          isDisabled={d.empty}
          loading={d.busy}
          onPress={() => d.submit()}
        >
          {internal ? t('common.comment.submit_internal.label') : t('common.comment.submit.label')}
        </Button>
      </div>
      <VisuallyHidden role="status">{d.said}</VisuallyHidden>
    </div>
  );
}
