import { useLocale, useT } from '@/platform';
import { SimpleTable } from '@/ui-kit';
import { statusColumns } from './status-columns.jsx';
import { canPatch, docOf, sortStatuses } from './workflows-model.js';

/** Statuses of the shown document, in category order; the Edit button of a row opens the status dialog.
 * @param {{ workflow: any, permissions: string[], onEdit: (id: string) => void }} props */
export function StatusesTab({ workflow, permissions, onEdit }) {
  const t = useT();
  const { locale } = useLocale();
  const can = canPatch(permissions) && !workflow.archived_at;
  return (
    <SimpleTable
      label={t('admin_workflows.statuses.table.aria')}
      columns={statusColumns(t, { locale, permissions, can, onEdit })}
      rows={sortStatuses(docOf(workflow).statuses)}
      getRowId={(s) => s.id}
      empty={t('admin_workflows.statuses.empty.title')}
    />
  );
}
