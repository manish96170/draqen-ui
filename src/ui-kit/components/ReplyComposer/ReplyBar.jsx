import { useT } from '@/platform/i18n/react.js';
import { Button } from '../Button/index.jsx';
import { Menu } from '../Menu/index.jsx';
import { Picker } from '../Picker/index.jsx';
import { Switch } from '../Switch/index.jsx';

/** @param {{ canned: any[], insert: (id: string) => void }} p */
function CannedButton({ canned, insert }) {
  const t = useT();
  return (
    <Picker
      label={t('common.reply.canned.label')}
      options={canned.map((c) => ({
        id: c.id,
        label: c.title,
        hint: c.shortcut && `/${c.shortcut}`,
      }))}
      onChange={insert}
      trigger={
        <Button size="sm" icon="book">
          {t('common.reply.canned.label')}
        </Button>
      }
    />
  );
}

/** @param {{ macros: { id: string, name: string }[], onMacro?: (m: any) => void }} p */
function MacroButton({ macros, onMacro }) {
  const t = useT();
  return (
    <Menu
      label={t('common.reply.macros.label')}
      items={macros.map((m) => ({ id: m.id, label: m.name, onSelect: () => onMacro?.(m) }))}
      trigger={
        <Button size="sm" icon="bolt">
          {t('common.reply.macros.label')}
        </Button>
      }
    />
  );
}

/** @param {{ props: import('./index.jsx').ReplyComposerProps, d: any }} p */
function SendAs({ props, d }) {
  const t = useT();
  return (
    <Menu
      label={t('common.reply.send_as.label')}
      open={props.sendMenuOpen}
      onOpenChange={props.onSendMenuOpenChange}
      items={(props.sendOptions ?? []).map((o) => ({
        id: o.id,
        label: o.label,
        disabled: d.empty,
        onSelect: () => d.submit({ status: o.status }),
      }))}
      trigger={
        <Button size="sm" iconEnd="chevronDown">
          {t('common.reply.send_as.label')}
        </Button>
      }
    />
  );
}

/**
 * Action bar of the reply composer: canned responses, macros, translate preview switch, send-as menu, send.
 * @param {{ props: import('./index.jsx').ReplyComposerProps, d: ReturnType<typeof import('../../primitives/use-draft-send.js').useDraftSend>,
 *   internal: boolean, preview: boolean, setPreview: (v: boolean) => void, insert: (id: string) => void }} p
 */
export function ReplyBar({ props, d, internal, preview, setPreview, insert }) {
  const t = useT();
  const { canned = [], macros = [], sendOptions = [], onMacro, translate } = props;
  return (
    <div className="dq-reply__bar">
      {canned.length > 0 && <CannedButton canned={canned} insert={insert} />}
      {macros.length > 0 && <MacroButton macros={macros} onMacro={onMacro} />}
      {translate && !internal && (
        <Switch checked={preview} onChange={setPreview} label={t('common.reply.translate.label')} />
      )}
      <span className="dq-reply__grow" />
      {sendOptions.length > 0 && <SendAs props={props} d={d} />}
      <Button
        variant="primary"
        icon="send"
        shortcut={props.submitKey === 'enter' ? 'Enter' : 'Mod+Enter'}
        isDisabled={d.empty}
        loading={d.busy}
        onPress={() => d.submit()}
      >
        {internal ? t('common.comment.submit_internal.label') : t('common.reply.send.label')}
      </Button>
    </div>
  );
}
