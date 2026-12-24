import { useEffect, useRef } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { IconButton, Popover } from '@/ui-kit';
import { useHistorySnapshot, useHistoryStore } from '../history-context.jsx';
import { HistoryPanel } from './HistoryPanel.jsx';
import css from './history.css?dq';

/** A disabled button cannot keep focus: when the step just taken disabled it, focus goes to the clock. @param {import('../history-store.js').HistorySnapshot} snap */
function useFocusRescue(snap) {
  const last = useRef(/** @type {HTMLElement | null} */ (null));
  const clock = useRef(/** @type {HTMLElement | null} */ (null));
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when a step button may have become disabled
  useEffect(() => {
    if (last.current?.hasAttribute('disabled')) clock.current?.focus();
    last.current = null;
  }, [snap.canBack, snap.canForward]);
  return { last, clock };
}

/**
 * Back and forward buttons plus the clock popover (recent issues and this session), disabled at the ends of the
 * stack. Lazy: it loads with the menus after the first render. Renders nothing without a history store.
 */
export default function NavHistory() {
  const store = useHistoryStore();
  return store ? <Controls store={store} /> : null;
}

/** @param {{ store: NonNullable<ReturnType<typeof useHistoryStore>> }} props */
function Controls({ store }) {
  const t = useT();
  useInstallStyles('history', css);
  const snap = useHistorySnapshot(store);
  const { last, clock } = useFocusRescue(snap);
  /** @param {() => unknown} step */
  const press = (step) => (/** @type {{ target: Element }} */ e) => {
    last.current = /** @type {HTMLElement} */ (e.target.closest('button'));
    void step();
  };
  return (
    <div className="dq-history" data-dq-nav-history="">
      <IconButton
        icon="chevronLeft"
        label={t('shell.topbar.back.aria')}
        className="dq-history__step"
        isDisabled={!snap.canBack}
        onPress={press(store.back)}
      />
      <IconButton
        icon="chevronRight"
        label={t('shell.topbar.forward.aria')}
        className="dq-history__step"
        isDisabled={!snap.canForward}
        onPress={press(store.forward)}
      />
      <Popover
        label={t('shell.topbar.recent.aria')}
        trigger={<IconButton ref={clock} icon="clock" label={t('shell.topbar.recent.aria')} />}
      >
        {({ close }) => (
          <HistoryPanel
            snap={snap}
            close={close}
            go={(i) => {
              close();
              void store.goTo(i);
            }}
          />
        )}
      </Popover>
    </div>
  );
}
