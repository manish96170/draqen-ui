import { PermissionGate, Button, Chip, StatusIcon } from '@/ui-kit';
import { textOf } from './workflows-model.js';

/** @param {(k: string) => string} t @param {{ locale: string, permissions: string[], can: boolean, onEdit: (id: string) => void }} o */
export function statusColumns(t, { locale, permissions, can, onEdit }) {
  return [
    {
      id: 'name',
      header: t('admin_workflows.col.name.label'),
      render: (/** @type {any} */ s) => (
        <span className="dq-wf__name">
          <StatusIcon category={s.category} color={s.color} decorative />
          {textOf(s.name_i18n, locale, s.name_default)}
        </span>
      ),
    },
    {
      id: 'category',
      header: t('admin_workflows.col.category.label'),
      // i18n-key: admin_workflows.category.triage.label, admin_workflows.category.backlog.label, admin_workflows.category.unstarted.label, admin_workflows.category.started.label, admin_workflows.category.completed.label, admin_workflows.category.canceled.label
      render: (/** @type {any} */ s) => t(`admin_workflows.category.${s.category}.label`),
    },
    {
      id: 'customer',
      header: t('admin_workflows.col.customer_label.label'),
      render: (/** @type {any} */ s) => textOf(s.customer_label, locale) || '-',
    },
    {
      id: 'sla',
      header: t('admin_workflows.col.sla.label'),
      render: (/** @type {any} */ s) =>
        s.sla_pause?.enabled ? (
          <Chip tone="accent" label={t('admin_workflows.sla.pause.label')} />
        ) : (
          '-'
        ),
    },
    {
      id: 'edit',
      header: t('admin_workflows.col.actions.label'),
      render: (/** @type {any} */ s) => (
        <PermissionGate permissions={permissions} perm="workflow.edit">
          <Button
            isDisabled={!can}
            aria-label={`${t('admin_workflows.status.edit.label')}: ${textOf(s.name_i18n, locale, s.name_default)}`}
            onPress={() => onEdit(s.id)}
          >
            {t('admin_workflows.status.edit.label')}
          </Button>
        </PermissionGate>
      ),
    },
  ];
}
