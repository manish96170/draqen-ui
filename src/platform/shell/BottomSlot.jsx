import { Suspense } from 'react';

/**
 * The `bottom` row of the app grid. A slot given by the host replaces only the tab bar (the layout still renders the drawer and menu host, `bar` false); without one the phone bar (`children`, a lazy
 * layout) shows on a phone, while its chunk loads as an empty box of the same height (no layout shift). Hidden otherwise.
 * @param {{ phone: boolean, custom?: import('react').ReactNode, children?: import('react').ReactNode }} props
 */
export function BottomSlot({ phone, custom, children }) {
  return (
    <div data-dq-slot="bottom" hidden={!phone && !custom}>
      {custom}
      {phone ? (
        <Suspense
          fallback={custom ? null : <div className="dq-bottom-reserve" aria-hidden="true" />}
        >
          {children}
        </Suspense>
      ) : null}
    </div>
  );
}
