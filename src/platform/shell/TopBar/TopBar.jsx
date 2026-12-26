import { lazy, Suspense } from 'react';
import { useRoute } from '@/platform/router/react.jsx';
import { useT } from '@/platform/i18n/react.js';
import { useHistoryStatus } from '../history-context.jsx';

// Same lazy chunk as the sidebar menus (one import, one chunk): the help button appears after the first render.
const Menus = lazy(() => import('@/platform/menus/Menus.jsx'));
const NavHistory = lazy(() => import('../NavHistory/NavHistory.jsx'));

const MenuIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" role="presentation" focusable="false">
    <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" fill="none" />
  </svg>
);

/**
 * Top bar (banner landmark): skip link, navigation toggle (narrow screens only), page title and the
 * trailing slot for later controls such as search and notifications.
 * @param {{ navId: string, navOpen: boolean, onToggleNav: () => void, onSkip: () => void,
 *   toggleRef?: import('react').Ref<HTMLButtonElement>,
 *   commands?: import('@/platform/command/registry.js').CommandRegistry, children?: import('react').ReactNode }} props
 */
export function TopBar({ navId, navOpen, onToggleNav, onSkip, toggleRef, commands, children }) {
  const t = useT();
  const { title } = useRoute();
  const store = useHistoryStatus();
  const placeholder = (
    <span
      className="dq-history-wait"
      data-error={store === null ? '' : undefined}
      aria-hidden="true"
    />
  );
  return (
    <header data-dq-slot="header">
      {/* biome-ignore lint/a11y/useValidAnchor: skip link moves focus to the main landmark */}
      <a
        className="dq-skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          onSkip();
        }}
      >
        {t('shell.topbar.skip.label')}
      </a>
      <button
        ref={toggleRef}
        type="button"
        className="dq-icon-btn dq-nav-toggle"
        aria-controls={navId}
        aria-expanded={navOpen}
        aria-label={
          navOpen ? t('shell.topbar.menu_close.label') : t('shell.topbar.menu_open.label')
        }
        onClick={onToggleNav}
      >
        <MenuIcon />
      </button>
      <Suspense fallback={placeholder}>{store ? <NavHistory /> : placeholder}</Suspense>
      <p className="dq-topbar-title">{title || t('shell.topbar.title.default')}</p>
      <div className="dq-topbar-end" data-dq-slot-content="topbar">
        {commands ? (
          <Suspense fallback={null}>
            <Menus kind="help" commands={commands} />
          </Suspense>
        ) : null}
        {children}
      </div>
    </header>
  );
}
