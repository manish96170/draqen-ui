import { lazy, Suspense, useId, useMemo, useRef } from 'react';
import { Link, useNavigate, useRoute } from '@/platform/router/react.jsx';
import { useT } from '@/platform/i18n/react.js';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import { useBreakpoint } from '@/platform/responsive/useBreakpoint.js';
import { BottomSlot } from '../BottomSlot.jsx';
import { useInstallStyles } from '../styles-context.js';
import { Icon, Tabs } from '@/ui-kit';
import { CUSTOMER_TABS, limitedRegistry, tabOfPath } from './customer-nav.js';
import { useCustomerCommands } from './use-customer-commands.js';
import customerCss from './customer.css?dq';

const Menus = lazy(() => import('@/platform/menus/Menus.jsx'));
const CustomerBottom = lazy(() => import('@/platform/responsive/layouts/CustomerBottom.jsx'));

/** The routed page as the panel of the selected tab (a page outside the three tabs is a plain block). @param {{ tab: string, idBase: string, tabs: boolean, children?: import('react').ReactNode }} props */
function TabPage({ tab, idBase, tabs, children }) {
  const aria =
    tab && tabs
      ? {
          role: 'tabpanel',
          id: `${idBase}-panel-${tab}`,
          'aria-labelledby': `${idBase}-tab-${tab}`,
        }
      : {};
  return (
    <div className="dq-customer-tabpanel" {...aria}>
      {children}
    </div>
  );
}

/** The page: a tab panel while the top tabs exist, otherwise a named main region (the phone bar is a nav, not tabs). @param {{ mainRef: import('react').Ref<HTMLElement>, tab: string, idBase: string, tabs: boolean, children?: import('react').ReactNode }} props */
function CustomerMain({ mainRef, tab, idBase, tabs, children }) {
  const t = useT();
  return (
    <main
      data-dq-slot="main"
      id="main"
      ref={mainRef}
      tabIndex={-1}
      aria-label={tabs ? undefined : t('shell.customer.main.aria')}
    >
      <TabPage tab={tab} idBase={idBase} tabs={tabs}>
        {children}
      </TabPage>
    </main>
  );
}

/**
 * Customer and guest layout (F26 9.8.4): brand, the three tabs, help and profile menus in one top bar and no
 * sidebar. On a phone the tabs move to a bottom bar (F26-U23; `slots.bottom` replaces it) and the menus to its drawer. The routed page is the tab panel.
 * `children` is the page; `overlays` receives the command registry limited to the customer's entities.
 * @param {{ mode: string, mount: string, slots?: import('../Shell.jsx').ShellSlots,
 *   commands?: import('@/platform/command/registry.js').CommandRegistry, footer: import('react').ReactNode,
 *   overlays?: (commands: import('@/platform/command/registry.js').CommandRegistry) => import('react').ReactNode,
 *   children?: import('react').ReactNode }} props
 */
export default function CustomerLayout({
  mode,
  mount,
  slots = {},
  commands,
  footer,
  overlays,
  children,
}) {
  const t = useT();
  useInstallStyles('customer', customerCss);
  const idBase = `${useId()}-customer`;
  const mainRef = useRef(/** @type {HTMLElement | null} */ (null));
  const { path } = useRoute();
  const navigate = useNavigate();
  const tab = tabOfPath(path);
  const phone = useBreakpoint() === 'phone';
  const bar = phone && !slots.bottom;
  const workspace = useSelector(selectSession)?.workspace?.name;
  useCustomerCommands(commands);
  // i18n-key: shell.customer.nav.my_tickets.label, shell.customer.nav.new_ticket.label, shell.customer.nav.knowledge_base.label
  const items = CUSTOMER_TABS.map((c) => ({ id: c.id, label: t(c.labelKey) }));
  const limited = useMemo(() => (commands ? limitedRegistry(commands) : null), [commands]);
  return (
    <div
      className="dq-app"
      data-dq-shell
      data-dq-layout="customer"
      data-dq-mode={mode}
      data-dq-mount={mount}
    >
      <header data-dq-slot="header">
        {/* biome-ignore lint/a11y/useValidAnchor: skip link moves focus to the main landmark */}
        <a
          className="dq-skip"
          href="#main"
          onClick={(e) => (e.preventDefault(), mainRef.current?.focus())}
        >
          {t('shell.topbar.skip.label')}
        </a>
        <Link className="dq-customer-brand" to={CUSTOMER_TABS[0].to}>
          <Icon name="bolt" size={20} />
          <span className="dq-customer-name">{workspace || t('shell.topbar.title.default')}</span>
        </Link>
        {bar ? null : (
          <nav className="dq-customer-nav" aria-label={t('shell.customer.nav.aria')}>
            <Tabs
              items={items}
              value={tab}
              idBase={idBase}
              label={t('shell.customer.nav.aria')}
              onChange={(id) => void navigate(CUSTOMER_TABS.find((c) => c.id === id)?.to ?? '/')}
            />
          </nav>
        )}
        <div className="dq-topbar-end dq-customer-end" data-dq-slot-content="topbar">
          {commands ? (
            <Suspense fallback={null}>
              <Menus kind={bar ? 'host' : 'customer'} commands={commands} />
            </Suspense>
          ) : null}
          {slots.topBar}
        </div>
      </header>
      <CustomerMain mainRef={mainRef} tab={tab} idBase={idBase} tabs={!bar}>
        {children}
      </CustomerMain>
      {footer}
      <BottomSlot phone={phone} custom={slots.bottom}>
        {bar ? <CustomerBottom tab={tab} commands={commands} /> : null}
      </BottomSlot>
      {limited ? overlays?.(limited) : null}
    </div>
  );
}
