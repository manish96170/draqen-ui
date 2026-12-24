import { createPortal } from 'react-dom';
import { useUNSAFE_PortalContext as usePortalContext } from 'react-aria/PortalProvider';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Toast.css?dq';
import { ToastItem } from './ToastItem.jsx';

// Placement is inline: component CSS never positions. Start side, bottom; the region itself ignores the pointer.
/** @type {import('react').CSSProperties} */
const PLACE = {
  position: 'fixed',
  insetInlineStart: 'var(--dq-space-6)',
  insetBlockEnd: 'max(var(--dq-space-6), env(safe-area-inset-bottom))',
};

/**
 * The notification area, rendered in the app's layer root. Polite toasts sit in a `role="status"` group and errors in
 * a `role="alert"` group, both always mounted, so each new toast is announced once (no `aria-live` on the region too).
 * `data-react-aria-top-layer` keeps it readable and reachable while a modal dialog is open.
 * @param {{ toasts: (import('./context.js').ToastInput & { id: number })[], onClose: (id: number, restoreFocus: boolean) => void,
 *   onHold: (reason: 'hover' | 'focus', on: boolean) => void, onEnter: (el: Element | null) => void,
 *   regionRef: import('react').RefObject<HTMLDivElement | null> }} props
 */
export function ToastRegion({ toasts, onClose, onHold, onEnter, regionRef }) {
  useKitStyles('toast', css);
  const t = useT();
  const { getContainer } = usePortalContext();
  const list = (/** @type {boolean} */ urgent) =>
    toasts
      .filter((x) => (x.kind === 'error') === urgent)
      .map((x) => <ToastItem key={x.id} toast={x} onClose={(r) => onClose(x.id, r)} />);
  const region = (
    // biome-ignore lint/a11y/useSemanticElements: a div region, <section> would drop out of the landmark list when unnamed
    <div
      ref={regionRef}
      className="dq-toasts"
      style={PLACE}
      role="region"
      aria-label={t('a11y.toast.region.aria')}
      data-react-aria-top-layer="true"
      onMouseEnter={() => onHold('hover', true)}
      onMouseLeave={() => onHold('hover', false)}
      onFocus={(e) => {
        onHold('focus', true);
        if (!e.currentTarget.contains(e.relatedTarget)) onEnter(e.relatedTarget);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onHold('focus', false);
      }}
    >
      <div className="dq-toasts__group" role="status" aria-atomic="false">
        {list(false)}
      </div>
      <div className="dq-toasts__group" role="alert" aria-atomic="false">
        {list(true)}
      </div>
    </div>
  );
  const container = getContainer?.();
  return container ? createPortal(region, container) : region;
}
