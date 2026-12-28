import { Chip } from '@/ui-kit';
import { statusName } from './workflows-model.js';
import { Toggle } from './Toggle.jsx';

/** @param {any} tr @param {any[]} sts @param {string} locale @param {(k: string) => string} t */
export const moveOf = (tr, sts, locale, t) =>
  `${tr.from_status_id ? statusName(sts, tr.from_status_id, locale) : t('admin_workflows.transitions.any.label')} \u2192 ${statusName(sts, tr.to_status_id, locale)}`;

/** @param {(k: string) => string} t @param {{ sts: any[], locale: string, editable: boolean, toggle: (tr: any, on: boolean) => unknown }} o */
export function transitionColumns(t, { sts, locale, editable, toggle }) {
  return [
    {
      id: 'move',
      header: t('admin_workflows.transitions.col.move.label'),
      render: (/** @type {any} */ tr) => moveOf(tr, sts, locale, t),
    },
    {
      id: 'access',
      header: t('admin_workflows.transitions.col.access.label'),
      render: (/** @type {any} */ tr) =>
        tr.access_mode === 'restricted'
          ? t('admin_workflows.transitions.restricted.label')
          : t('admin_workflows.transitions.everyone.label'),
    },
    {
      id: 'gates',
      header: t('admin_workflows.transitions.col.gates.label'),
      render: (/** @type {any} */ tr) =>
        (tr.gates ?? []).length === 0
          ? '-'
          : tr.gates.map((/** @type {any} */ g) => (
              <Chip key={g.id} tone={g.is_enabled ? 'accent' : 'neutral'} label={g.gate_type} />
            )),
    },
    {
      id: 'enabled',
      header: t('admin_workflows.transitions.col.enabled.label'),
      render: (/** @type {any} */ tr) => (
        <Toggle
          aria-label={`${t('admin_workflows.transitions.enabled.label')}: ${moveOf(tr, sts, locale, t)}`}
          checked={tr.is_enabled}
          disabled={!editable}
          onChange={(on) => toggle(tr, on)}
        />
      ),
    },
  ];
}
