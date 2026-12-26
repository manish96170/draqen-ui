import { useRef } from 'react';
import { Button, Menu, MenuSection, MenuTrigger, Popover, Separator } from 'react-aria-components';
import { pickerLocales } from '@/platform/i18n/locale-set.js';
import { useI18n, useT } from '@/platform/i18n/react.js';
import { Item, MenuHeading } from './MenuParts.jsx';
import { THEMES, initialsOf } from './model.js';
import { announce, useThemePicker } from './theme-language.js';
import { useMenuActions } from './use-menu-actions.js';

/** One radio group of the menu. @param {{ heading: string, value: string, onPick: (value: string) => void, children: import('react').ReactNode }} props */
function Choice({ heading, value, onPick, children }) {
  return (
    <MenuSection
      selectionMode="single"
      selectedKeys={[value]}
      onSelectionChange={(keys) => {
        const [next] = [...keys];
        if (typeof next === 'string') onPick(next);
      }}
    >
      <MenuHeading>{heading}</MenuHeading>
      {children}
    </MenuSection>
  );
}

/** @param {{ theme: string, onPick: (value: string) => void }} props */
function ThemeChoice({ theme, onPick }) {
  const t = useT();
  // i18n-key: shell.menu.theme.system, shell.menu.theme.light, shell.menu.theme.dark, shell.menu.theme.high_contrast
  const label = (/** @type {string} */ id) => t(`shell.menu.theme.${id.replace('-', '_')}`);
  return (
    <Choice heading={t('shell.menu.theme.heading')} value={theme} onPick={onPick}>
      {THEMES.map((id) => (
        <Item key={id} id={id} label={label(id)} />
      ))}
    </Choice>
  );
}

/** @param {{ onPicked: (locale: string) => void }} props */
function LanguageChoice({ onPicked }) {
  const t = useT();
  const i18n = useI18n();
  const { locale } = i18n.getSnapshot();
  return (
    <Choice
      heading={t('shell.menu.language.heading')}
      value={locale}
      onPick={(next) => (void i18n.setLocale(next), onPicked(next))}
    >
      {pickerLocales().map((l) => (
        <Item key={l.code} id={l.code} label={l.nativeName} />
      ))}
    </Choice>
  );
}

/** @param {{ staff: boolean, go: (where: 'profile' | 'preferences') => void }} props */
function Personal({ staff, go }) {
  const t = useT();
  return (
    <MenuSection>
      {staff ? (
        <Item id="profile" label={t('shell.menu.user.profile')} onAction={() => go('profile')} />
      ) : null}
      <Item
        id="preferences"
        label={t('shell.menu.user.preferences')}
        onAction={() => go('preferences')}
      />
    </MenuSection>
  );
}

/**
 * User menu: avatar and name at the bottom of the sidebar. Customers get Preferences, theme, language and log out.
 * `placement` is where the popover opens (the sidebar menu opens upwards, the customer top bar menu downwards).
 * @param {{ session: any, staff: boolean, placement?: string }} props
 */
export function UserMenu({ session, staff, placement = 'top start' }) {
  const t = useT();
  const { controller, go } = useMenuActions();
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  const { theme, pick } = useThemePicker(ref);
  const name = String(
    session.user?.name || session.user?.email || t('shell.menu.user.default_name'),
  );
  return (
    <div className="dq-menu-slot dq-menu-slot--user" data-dq-menu="user" ref={ref}>
      <MenuTrigger>
        <Button className="dq-menu-btn" aria-label={t('shell.menu.user.button', { name })}>
          <span className="dq-avatar">{initialsOf(name)}</span>
          <span className="dq-menu-btn-text">{name}</span>
        </Button>
        <Popover className="dq-menu-pop" placement={/** @type {any} */ (placement)}>
          <Menu className="dq-menu" aria-label={t('shell.menu.user.aria')}>
            <Personal staff={staff} go={go} />
            <ThemeChoice theme={theme} onPick={pick} />
            <LanguageChoice onPicked={(next) => announce('language', next, ref.current)} />
            <Separator className="dq-menu-sep" />
            <Item
              id="logout"
              label={t('shell.menu.logout.item')}
              danger
              onAction={() => void controller.logout()}
            />
          </Menu>
        </Popover>
      </MenuTrigger>
    </div>
  );
}
