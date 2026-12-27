import { useT } from '@/platform/i18n/react.js';
import { Select } from '../Select/index.jsx';
import { SettingRow } from '../SettingRow/index.jsx';
import { Switch } from '../Switch/index.jsx';

/** @param {{ kind?: 'select'|'switch', label: string, hint?: string, value: string|boolean,
 * options?: {id: string, label: string}[], onChange?: (value: any) => void, overridden?: boolean,
 * locked?: boolean, from?: string, lockReason?: string, onReset?: () => void }} props */
export function PrefRow({
  kind = 'select',
  label,
  hint,
  value,
  options = [],
  onChange,
  overridden,
  locked,
  from,
  lockReason,
  onReset,
}) {
  const source = locked ? 'locked' : overridden ? 'overridden' : 'inherited';
  const effectiveValue = useEffectiveValue({ kind, options, value });
  return (
    <SettingRow
      label={label}
      hint={hint}
      source={source}
      from={from}
      lockReason={lockReason}
      onReset={onReset}
      effectiveValue={effectiveValue}
      lockedRole={kind === 'switch' ? 'switch' : 'combobox'}
      checked={!!value}
    >
      {kind === 'switch' ? (
        <Switch aria-label={label} checked={!!value} onChange={onChange} />
      ) : (
        <Select aria-label={label} value={String(value)} options={options} onChange={onChange} />
      )}
    </SettingRow>
  );
}

/** @param {{ kind: 'select'|'switch', options: {id: string, label: string}[], value: string|boolean }} props */
function useEffectiveValue({ kind, options, value }) {
  const t = useT();
  if (kind === 'select') return options.find((o) => o.id === value)?.label ?? String(value);
  return value ? t('common.setting.on.label') : t('common.setting.off.label');
}
