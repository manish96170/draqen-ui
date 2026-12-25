import { lazy, Suspense, useEffect, useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useRoute } from '@/platform/router/react.jsx';
import { CUSTOMER_TABS } from '@/platform/shell/layouts/customer-nav.js';
import { Drawer } from '@/ui-kit/components/Drawer/index.jsx';
import { BottomTabs } from '../BottomTabs.jsx';

const Menus = lazy(() => import('@/platform/menus/Menus.jsx'));

/**
 * Customer phone bar (F26 9.8.4, 9.11): My tickets, New ticket, Knowledge base and Menu. Menu opens a Drawer with
 * the help and profile menus, which the top bar gives up on the phone.
 * @param {{ tab: string, commands?: import('@/platform/command/registry.js').CommandRegistry }} props `tab` is the id of the current tab
 */
export default function CustomerBottom({ tab, commands }) {
  const t = useT();
  const { path } = useRoute();
  const [open, setOpen] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a navigation closes the drawer
  useEffect(() => setOpen(false), [path]);
  const items = [
    ...CUSTOMER_TABS.map((c) => ({
      id: c.id,
      // i18n-key: shell.customer.nav.my_tickets.label, shell.customer.nav.new_ticket.label, shell.customer.nav.knowledge_base.label
      label: t(c.labelKey),
      icon: { my_tickets: 'inbox', new_ticket: 'plus', knowledge_base: 'book' }[c.id] ?? 'dot',
      to: c.to,
      current: c.id === tab,
    })),
    {
      id: 'menu',
      label: t('shell.tabs.menu.label'),
      icon: 'list',
      expanded: open,
      onPress: () => setOpen(true),
    },
  ];
  return (
    <>
      <BottomTabs items={items} label={t('shell.customer.nav.aria')} />
      <Drawer open={open} onOpenChange={setOpen} side="end" title={t('shell.drawer.menu.title')}>
        {commands ? (
          <Suspense fallback={null}>
            <Menus kind="items" commands={commands} />
          </Suspense>
        ) : null}
      </Drawer>
    </>
  );
}
