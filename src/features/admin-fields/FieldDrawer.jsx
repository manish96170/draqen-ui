import { useFormat, useLocale, useT } from '@/platform';
import { Banner, Chip, Drawer, PermissionGate, Skeleton } from '@/ui-kit';
import { fieldsApi } from './api.js';
import { FieldActions } from './FieldActions.jsx';
import { FieldUsage } from './FieldUsage.jsx';
import { kindLabel, nameOf, statusLabel, textOf, typeLabel } from './fields-model.js';
import { useQuery } from './use-query.js';

/** @param {{ field: import('./fields-model.js').FieldDef, permissions: string[], onChanged: () => unknown, onClose: () => void }} props */
function Body({ field, permissions, onChanged, onClose }) {
  const t = useT();
  const fmt = useFormat();
  const { locale } = useLocale();
  const options = (field.options ?? []).filter((o) => !o.archived_at);
  return (
    <div className="dq-fields__detail">
      <dl className="dq-fields__meta">
        <dt>{t('admin_fields.col.key.label')}</dt>
        <dd className="dq-fields__code">{field.key}</dd>
        <dt>{t('admin_fields.col.kind.label')}</dt>
        <dd>{kindLabel(t)(field.kind)}</dd>
        <dt>{t('admin_fields.col.type.label')}</dt>
        <dd>{typeLabel(t, field.type)}</dd>
        <dt>{t('admin_fields.col.status.label')}</dt>
        <dd>
          <Chip tone={field.archived ? 'warning' : 'success'} label={statusLabel(t, field)} />
        </dd>
        {field.updated_at && (
          <>
            <dt>{t('admin_fields.detail.updated.label')}</dt>
            <dd>{fmt.date(new Date(field.updated_at))}</dd>
          </>
        )}
      </dl>
      {textOf(field.description_i18n, locale) && <p>{textOf(field.description_i18n, locale)}</p>}
      {options.length > 0 && (
        <section aria-label={t('admin_fields.detail.options.title')}>
          <h3>{t('admin_fields.detail.options.title')}</h3>
          <ul className="dq-fields__list">
            {options.map((o) => (
              <li key={o.id}>{textOf(o.label_i18n, locale, o.key)}</li>
            ))}
          </ul>
        </section>
      )}
      {field.kind === 'custom' && field.id && (
        <PermissionGate permissions={permissions} perm="field.usage.read">
          <FieldUsage id={field.id} />
        </PermissionGate>
      )}
      <FieldActions
        field={field}
        permissions={permissions}
        onChanged={onChanged}
        onClose={onClose}
      />
    </div>
  );
}

/** Detail drawer of one field; closed while `field` is null. A custom field is read again (getField) so an edit
 * sends the current version; the list row is shown meanwhile.
 * @param {{ field: import('./fields-model.js').FieldDef | null, permissions: string[], onClose: () => void, onChanged: () => unknown }} props */
export function FieldDrawer({ field, permissions, onClose, onChanged }) {
  const t = useT();
  const { locale } = useLocale();
  const fresh = useQuery(fieldsApi.getField, { id: field?.id }, { skip: !field?.id });
  const shown = fresh.data ?? field;
  const changed = async () => {
    await fresh.refetch();
    return onChanged();
  };
  return (
    <Drawer
      open={field !== null}
      onOpenChange={(o) => !o && onClose()}
      title={shown ? nameOf(shown, locale) : t('admin_fields.page.title')}
      size="md"
      closeLabel={t('admin_fields.detail.close.label')}
    >
      {fresh.loading && !shown && <Skeleton lines={5} />}
      {shown && (
        <>
          <Banner tone="info">{t('admin_fields.unavailable.banner.body')}</Banner>
          <Body field={shown} permissions={permissions} onChanged={changed} onClose={onClose} />
        </>
      )}
    </Drawer>
  );
}
