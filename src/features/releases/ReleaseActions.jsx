import { useState } from 'react';
import { useT } from '@/platform';
import { Button, PermissionGate, Tooltip } from '@/ui-kit';
import { DeleteReleaseDialog } from './DeleteReleaseDialog.jsx';
import { ReleaseFormDialog } from './ReleaseFormDialog.jsx';

const UNAVAILABLE = ['notes', 'publish', 'announce', 'move', 'pipeline'];

/** @param {ReturnType<typeof useT>} t */
const labelsOf = (t) =>
  // i18n-key: releases.action.notes.label, releases.action.publish.label, releases.action.announce.label, releases.action.move.label, releases.action.pipeline.label
  UNAVAILABLE.map((id) => ({ id, label: t(`releases.action.${id}.label`) }));

/** Buttons of the detail drawer. Edit and delete are real; notes, publishing, announcing, moving unresolved issues and
 * pipeline usage need operations that are not mounted yet, so they stay disabled with a stated reason.
 * @param {{ release: import('./releases-model.js').Version, teams: { id: string, name: string }[], permissions: string[],
 *   onChanged: () => unknown, onClose: () => void }} props */
export function ReleaseActions({ release, teams, permissions, onChanged, onClose }) {
  const t = useT();
  const [dialog, setDialog] = useState(/** @type {null | 'edit' | 'delete'} */ (null));
  return (
    <div className="dq-releases__actions" data-tour-id="releases.detail.actions">
      {labelsOf(t).map(({ id, label }) => (
        <Tooltip key={id} content={t('releases.unavailable.hint')}>
          <Button isDisabled aria-label={`${label}: ${t('releases.unavailable.hint')}`}>
            {label}
          </Button>
        </Tooltip>
      ))}
      <PermissionGate permissions={permissions} perm="release.manage">
        <Button onPress={() => setDialog('edit')}>{t('releases.edit.open.label')}</Button>
      </PermissionGate>
      <PermissionGate permissions={permissions} perm="version.manage">
        <Button variant="danger" icon="trash" onPress={() => setDialog('delete')}>
          {t('releases.delete.open.label')}
        </Button>
      </PermissionGate>
      {dialog === 'edit' && (
        <ReleaseFormDialog
          release={release}
          teams={teams}
          onClose={() => setDialog(null)}
          onDone={onChanged}
        />
      )}
      {dialog === 'delete' && (
        <DeleteReleaseDialog
          release={release}
          onClose={() => setDialog(null)}
          onDeleted={async () => {
            setDialog(null);
            onClose();
            await onChanged();
          }}
        />
      )}
    </div>
  );
}
