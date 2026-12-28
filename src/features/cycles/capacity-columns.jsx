import { Chip } from '@/ui-kit';

/** @param {ReturnType<typeof import('@/platform').useT>} t @param {ReturnType<typeof import('@/platform').useFormat>} fmt */
export function capacityColumns(t, fmt) {
  const end = /** @type {const} */ ('end');
  return [
    {
      id: 'user',
      header: t('cycles.capacity.col_member.label'),
      render: (/** @type {any} */ r) => r.user_id,
    },
    {
      id: 'capacity',
      header: t('cycles.capacity.col_capacity.label'),
      align: end,
      render: (/** @type {any} */ r) => fmt.number(r.effective_capacity),
    },
    {
      id: 'planned',
      header: t('cycles.capacity.col_planned.label'),
      align: end,
      render: (/** @type {any} */ r) => fmt.number(r.planned),
    },
    {
      id: 'status',
      header: t('cycles.capacity.col_status.label'),
      render: (/** @type {any} */ r) =>
        r.over_capacity ? (
          <Chip tone="warning" icon="warning" label={t('cycles.capacity.over.label')} />
        ) : (
          <Chip tone="success" icon="check" label={t('cycles.capacity.ok.label')} />
        ),
    },
  ];
}
