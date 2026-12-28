import { useState } from 'react';
import { useT } from '@/platform';
import { Button, EmptyState, FormField, Input, Tooltip } from '@/ui-kit';
import { isUuid } from './workflows-model.js';

const UNAVAILABLE = ['list', 'create', 'versions', 'delete_status'];

/** @param {(k: string) => string} t @param {string} id */
// i18n-key: admin_workflows.action.list.label, admin_workflows.action.create.label, admin_workflows.action.versions.label, admin_workflows.action.delete_status.label
const labelOf = (t, id) => t(`admin_workflows.action.${id}.label`);

/** Opens a workflow by id. The list operation (`listWorkflows`) is not mounted yet, so there is no list to pick from.
 * @param {{ current: string, onOpen: (id: string) => void }} props */
export function OpenWorkflow({ current, onOpen }) {
  const t = useT();
  const [value, setValue] = useState(current);
  const valid = isUuid(value);
  return (
    <form
      className="dq-wf__open"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onOpen(value.trim());
      }}
    >
      <FormField
        label={t('admin_workflows.open.id.label')}
        hint={t('admin_workflows.open.id.hint')}
      >
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          invalid={value !== '' && !valid}
        />
      </FormField>
      <Button type="submit" variant="primary" isDisabled={!valid}>
        {t('admin_workflows.open.submit.label')}
      </Button>
      {UNAVAILABLE.map((id) => (
        <Tooltip key={id} content={t('admin_workflows.unavailable.hint')}>
          <Button
            isDisabled
            aria-label={`${labelOf(t, id)}: ${t('admin_workflows.unavailable.hint')}`}
          >
            {labelOf(t, id)}
          </Button>
        </Tooltip>
      ))}
    </form>
  );
}

export const NoWorkflow = () => {
  const t = useT();
  return (
    <EmptyState
      icon="list"
      title={t('admin_workflows.empty.title')}
      description={t('admin_workflows.empty.body')}
    />
  );
};
