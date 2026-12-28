import { useState } from 'react';
import { useLocale, useT } from '@/platform';
import { Banner, Button, Dialog, FormField, Input, PermissionGate } from '@/ui-kit';
import { useDraftPatch } from './use-draft-patch.js';
import { statusOps, textOf } from './workflows-model.js';
import { Toggle } from './Toggle.jsx';

/** Edit one status in the draft: name, customer label and SLA pause (`status.update`, `status.set_sla_pause`).
 * @param {{ workflow: any, status: any, permissions: string[], onClose: () => void, onDone: () => unknown }} props */
export function StatusDialog({ workflow, status, permissions, onClose, onDone }) {
  const t = useT();
  const { locale } = useLocale();
  const [name, setName] = useState(textOf(status.name_i18n, locale, status.name_default));
  const [label, setLabel] = useState(textOf(status.customer_label, locale));
  const [pause, setPause] = useState(Boolean(status.sla_pause?.enabled));
  const p = useDraftPatch(workflow, 'admin_workflows.draft.saved.toast', async () => {
    onClose();
    await onDone();
  });
  const save = () =>
    p.apply(
      statusOps(status, { name, customerLabel: label, pause }, locale),
      `${name}|${label}|${pause}`,
    );
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      dismissible={!p.busy}
      title={t('admin_workflows.status.edit.title')}
      closeLabel={t('admin_workflows.dialog.cancel.label')}
      footer={
        <>
          <Button onPress={onClose} isDisabled={p.busy}>
            {t('admin_workflows.dialog.cancel.label')}
          </Button>
          <Button variant="primary" loading={p.busy} isDisabled={!name.trim()} onPress={save}>
            {t('admin_workflows.draft.save.label')}
          </Button>
        </>
      }
    >
      <form
        className="dq-wf__form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <FormField label={t('admin_workflows.form.name.label')} required>
          <Input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField label={t('admin_workflows.form.customer_label.label')} optional>
          <Input value={label} maxLength={120} onChange={(e) => setLabel(e.target.value)} />
        </FormField>
        <PermissionGate
          permissions={permissions}
          perm="sla.policy.manage"
          mode="replace"
          fallback={<p className="dq-wf__muted">{t('admin_workflows.form.sla.denied.hint')}</p>}
        >
          <Toggle
            label={t('admin_workflows.form.sla_pause.label')}
            checked={pause}
            onChange={setPause}
          />
        </PermissionGate>
        {p.error && <Banner tone="danger">{p.error}</Banner>}
      </form>
    </Dialog>
  );
}
