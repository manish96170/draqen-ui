import { useState } from 'react';
import { useT } from '@/platform';
import { Banner, Button, PermissionGate } from '@/ui-kit';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { draftCalls } from './draft-calls.js';
import { DraftValidation } from './DraftValidation.jsx';

/** @typedef {null | 'discard' | 'publish' | 'archive' | 'restore'} Ask */

/** @param {{ workflow: any, permissions: string[], setAsk: (a: Ask) => void, onValidate: () => void }} props */
function Buttons({ workflow, permissions, setAsk, onValidate }) {
  const t = useT();
  const draft = workflow.draft;
  return (
    <div className="dq-wf__actions">
      <PermissionGate permissions={permissions} perm="workflow.edit">
        {draft && <Button onPress={onValidate}>{t('admin_workflows.validate.open.label')}</Button>}
        {draft && (
          <Button variant="danger" onPress={() => setAsk('discard')}>
            {t('admin_workflows.discard.open.label')}
          </Button>
        )}
        {workflow.archived_at ? (
          <Button onPress={() => setAsk('restore')}>
            {t('admin_workflows.restore.open.label')}
          </Button>
        ) : (
          <Button variant="danger" onPress={() => setAsk('archive')}>
            {t('admin_workflows.archive.open.label')}
          </Button>
        )}
      </PermissionGate>
      <PermissionGate permissions={permissions} perm="workflow.publish">
        {draft && (
          <Button variant="primary" onPress={() => setAsk('publish')}>
            {t('admin_workflows.publish.open.label')}
          </Button>
        )}
      </PermissionGate>
    </div>
  );
}

/** Draft banner with validate, publish and discard, and archive or restore of the workflow.
 * @param {{ workflow: any, permissions: string[], onChanged: () => unknown }} props */
export function DraftBar({ workflow, permissions, onChanged }) {
  const t = useT();
  const [ask, setAsk] = useState(/** @type {Ask} */ (null));
  const [check, setCheck] = useState(0);
  return (
    <div className="dq-wf__bar">
      {workflow.archived_at && (
        <Banner tone="warning">{t('admin_workflows.archived.banner.body')}</Banner>
      )}
      {workflow.draft && (
        <Banner tone="info" title={t('admin_workflows.draft.title')}>
          {t('admin_workflows.draft.body', { version: workflow.draft.version })}
        </Banner>
      )}
      <DraftValidation key={check} id={workflow.id} run={check > 0} />
      <Buttons
        workflow={workflow}
        permissions={permissions}
        setAsk={setAsk}
        onValidate={() => setCheck(check + 1)}
      />
      {ask && (
        <ConfirmDialog
          kind={ask}
          {...draftCalls(workflow)[ask]}
          onClose={() => setAsk(null)}
          onDone={() => {
            setCheck(0);
            return onChanged();
          }}
        />
      )}
    </div>
  );
}
