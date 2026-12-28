import { useT } from '@/platform';
import { Button, PermissionGate, SearchBar, Select } from '@/ui-kit';
import { STATES } from './releases-model.js';
import { stateLabel } from './ReleaseFormDialog.jsx';

/** Search and state filter; the filtering itself is on the client.
 * @param {{ filters: import('./releases-model.js').Filters, onChange: (p: Partial<import('./releases-model.js').Filters>) => void,
 *   permissions: string[], onCreate: () => void }} props */
export function ReleasesToolbar({ filters, onChange, permissions, onCreate }) {
  const t = useT();
  const status = [
    { id: 'active', label: t('releases.filter.active.label') },
    { id: 'all', label: t('releases.filter.all.label') },
    ...STATES.map((id) => ({ id, label: stateLabel(t, id) })),
  ];
  return (
    <search className="dq-releases__bar" data-tour-id="releases.list.filters">
      <div className="dq-releases__search">
        <SearchBar
          value={filters.q}
          onChange={(q) => onChange({ q })}
          label={t('releases.search.label')}
          placeholder={t('releases.search.placeholder')}
        />
      </div>
      <Select
        className="dq-releases__select"
        aria-label={t('releases.filter.state.label')}
        options={status}
        value={filters.state}
        onChange={(state) => onChange({ state })}
      />
      <span className="dq-releases__spacer" />
      <PermissionGate permissions={permissions} perm="version.manage">
        <Button
          variant="primary"
          icon="plus"
          onPress={onCreate}
          data-tour-id="releases.list.create"
        >
          {t('releases.create.open.label')}
        </Button>
      </PermissionGate>
    </search>
  );
}
