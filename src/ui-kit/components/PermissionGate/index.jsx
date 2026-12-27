import { useId } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './PermissionGate.css?dq';

/** @param {{ perm: string, permissions?: string[], mode?: 'hide'|'disable'|'replace',
 * fallback?: import('react').ReactNode, disabledLabel?: string, deniedLabel?: string,
 * children?: import('react').ReactNode }} props */
export function PermissionGate({
  perm,
  permissions,
  mode = 'hide',
  fallback = null,
  disabledLabel,
  deniedLabel,
  children,
}) {
  useKitStyles('permission-gate', css);
  const t = useT();
  const id = useId();
  if (
    typeof perm === 'string' &&
    perm &&
    Array.isArray(permissions) &&
    permissions.every((item) => typeof item === 'string') &&
    permissions.includes(perm)
  )
    return children;
  if (mode === 'replace') return fallback;
  if (mode !== 'disable') return null;
  return (
    <span className="dq-permission-gate">
      <button type="button" aria-disabled="true" aria-describedby={id}>
        {disabledLabel ?? t('common.setting.unavailable.label')}
      </button>
      <span id={id}>{deniedLabel ?? t('common.setting.no_permission.label')}</span>
    </span>
  );
}
