import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Chip } from '../Chip/index.jsx';
import { Icon } from '../Icon/index.jsx';
import css from './EntitlementLock.css?dq';

/** @param {{ feature: string, features?: string[], plan: string, inline?: boolean,
 * upgrade?: import('react').ReactNode, children?: import('react').ReactNode }} props */
export function EntitlementLock({ feature, features, plan, inline, upgrade, children }) {
  useKitStyles('entitlement-lock', css);
  const t = useT();
  if (
    typeof feature === 'string' &&
    feature &&
    Array.isArray(features) &&
    features.every((item) => typeof item === 'string') &&
    features.includes(feature)
  )
    return children;
  const message = t('common.setting.plan.label', { plan });
  if (inline) return <Chip icon="lock" tone="warning" label={message} />;
  return (
    <div className="dq-entitlement-lock">
      <Icon name="lock" />
      <strong>{message}</strong>
      {upgrade}
    </div>
  );
}
