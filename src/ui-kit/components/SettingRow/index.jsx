import { useId, useRef, useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Button } from '../Button/index.jsx';
import { SourceBadge } from '../SourceBadge/index.jsx';
import css from './SettingRow.css?dq';

/** @typedef {{ label: string, hint?: string, source?: 'inherited'|'overridden'|'locked', from?: string,
 * effectiveValue?: string, lockReason?: string, lockedRole?: 'switch'|'combobox', checked?: boolean,
 * onReset?: () => void, children?: import('react').ReactNode }} SettingRowProps */
/** @param {SettingRowProps} props */
export function SettingRow(props) {
  useKitStyles('setting-row', css);
  const t = useT();
  const id = useId();
  const pendingFocus = useRef(false);
  const [request, setRequest] = useState(0);
  // Reattach after each commit so the queried control is the one currently rendered.
  const control = (/** @type {HTMLDivElement | null} */ element) => {
    if (!element || !pendingFocus.current) return;
    pendingFocus.current = false;
    const target = /** @type {HTMLElement | null | undefined} */ (
      element.querySelector(
        'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), [tabindex="0"]',
      )
    );
    target?.focus();
  };
  const reset = () => {
    pendingFocus.current = true;
    props.onReset?.();
    setRequest((count) => count + 1);
  };
  // The invisible joiner changes the live-region text on every repeated request.
  const announcement = request
    ? t('common.setting.reset_requested.label', { label: props.label }) +
      (request % 2 === 0 ? '\u2060' : '')
    : '';
  return (
    <RowContent props={props} id={id} control={control} reset={reset} announcement={announcement} />
  );
}

/** @param {{ props: SettingRowProps, id: string, control: import('react').RefCallback<HTMLDivElement>,
 * reset: () => void, announcement: string }} args */
function RowContent({ props, id, control, reset, announcement }) {
  const { label, hint, children, lockedRole, checked, effectiveValue } = props;
  const locked = props.source === 'locked';
  return (
    <div className="dq-setting-row">
      <div className="dq-setting-row__text">
        <span id={`${id}-label`} className="dq-setting-row__label">
          {label}
        </span>
        {hint && <span>{hint}</span>}
      </div>
      <div className="dq-setting-row__control" ref={control}>
        {locked ? (
          <LockedControl id={id} role={lockedRole} checked={checked} value={effectiveValue} />
        ) : (
          children
        )}
      </div>
      <RowMeta props={props} id={id} reset={reset} />
      <span role="status">{announcement}</span>
    </div>
  );
}

/** @param {{ props: SettingRowProps, id: string, reset: () => void }} args */
function RowMeta({ props, id, reset }) {
  const t = useT();
  const { label, from, onReset, source = 'inherited', lockReason } = props;
  return (
    <div className="dq-setting-row__meta">
      <span id={`${id}-source`}>
        <SourceBadge source={source} from={from} />
      </span>
      {source === 'locked' && (
        <span id={`${id}-reason`}>{lockReason ?? t('common.setting.managed.label')}</span>
      )}
      {source === 'overridden' && onReset && (
        <Button
          size="sm"
          variant="ghost"
          aria-label={t('common.setting.reset_action.label', { label })}
          onPress={reset}
        >
          {t('common.setting.reset.label')}
        </Button>
      )}
    </div>
  );
}

/** @param {{ id: string, role?: 'switch'|'combobox', checked?: boolean, value?: string }} props */
function LockedControl({ id, role, checked, value }) {
  const attrs = {
    type: /** @type {'button'} */ ('button'),
    className: 'dq-setting-row__locked',
    'aria-labelledby': `${id}-label ${id}-value`,
    'aria-disabled': /** @type {const} */ (true),
    'aria-describedby': `${id}-reason ${id}-source`,
  };
  const text = <span id={`${id}-value`}>{value}</span>;
  return role === 'switch' ? (
    <button {...attrs} role="switch" aria-checked={!!checked}>
      {text}
    </button>
  ) : (
    <button {...attrs}>{text}</button>
  );
}
