import { useState } from 'react';
import { useT } from '@/platform';
import { Button, PermissionGate, Tooltip } from '@/ui-kit';
import { ArchiveFieldDialog } from './ArchiveFieldDialog.jsx';
import { EditFieldDialog } from './EditFieldDialog.jsx';

const UNAVAILABLE = ['convert', 'backfill', 'jobs'];

/** @param {ReturnType<typeof useT>} t */
const labelsOf = (t) =>
  // i18n-key: admin_fields.action.convert.label, admin_fields.action.backfill.label, admin_fields.action.jobs.label
  UNAVAILABLE.map((id) => ({ id, label: t(`admin_fields.action.${id}.label`) }));

/** Buttons of the detail drawer. Edit, archive and restore are real; change type, backfill and change jobs need
 * operations that are not mounted yet, so they stay disabled with a stated reason. Built-in fields are read-only.
 * @param {{ field: import('./fields-model.js').FieldDef, permissions: string[], onChanged: () => unknown, onClose: () => void }} props */
export function FieldActions({ field, permissions, onChanged, onClose }) {
  const t = useT();
  const [dialog, setDialog] = useState(/** @type {null | 'edit' | 'archive'} */ (null));
  const editable = field.kind !== 'builtin' && field.id !== null;
  return (
    <div className="dq-fields__actions">
      {labelsOf(t).map(({ id, label }) => (
        <Tooltip key={id} content={t('admin_fields.unavailable.hint')}>
          <Button isDisabled aria-label={`${label}: ${t('admin_fields.unavailable.hint')}`}>
            {label}
          </Button>
        </Tooltip>
      ))}
      {editable && (
        <PermissionGate permissions={permissions} perm="field.definition.manage">
          <Button isDisabled={field.archived} onPress={() => setDialog('edit')}>
            {t('admin_fields.edit.open.label')}
          </Button>
          <Button
            variant={field.archived ? 'secondary' : 'danger'}
            onPress={() => setDialog('archive')}
          >
            {field.archived
              ? t('admin_fields.restore.open.label')
              : t('admin_fields.archive.open.label')}
          </Button>
        </PermissionGate>
      )}
      {!editable && <p className="dq-fields__muted">{t('admin_fields.builtin.readonly.hint')}</p>}
      {dialog === 'edit' && (
        <EditFieldDialog field={field} onClose={() => setDialog(null)} onDone={onChanged} />
      )}
      {dialog === 'archive' && (
        <ArchiveFieldDialog
          field={field}
          onClose={() => setDialog(null)}
          onDone={async () => {
            await onChanged();
            onClose();
          }}
        />
      )}
    </div>
  );
}
