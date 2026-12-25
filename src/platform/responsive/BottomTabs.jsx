import { Link } from '@/platform/router/react.jsx';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { Icon } from '@/ui-kit/components/Icon/index.jsx';
import css from './bottom-tabs.css?dq';

/**
 * @typedef {{ id: string, label: string, icon: string, to?: string, current?: boolean, expanded?: boolean,
 *   onPress?: () => void }} BottomTab
 * A tab with `to` is a link (`aria-current="page"` when `current`); one with `onPress` is a button that opens
 * something (`expanded` reports a drawer it opened).
 */

/** @param {{ tab: BottomTab }} props */
function TabBody({ tab }) {
  return (
    <>
      <Icon name={tab.icon} size={20} />
      <span className="dq-tabbar__label">{tab.label}</span>
    </>
  );
}

/**
 * Phone bottom bar: a navigation landmark of links and buttons, not a tablist (it navigates between pages).
 * Safe-area padding comes from the `bottom` slot of the frame; each tab is at least `--dq-hit-min` high.
 * @param {{ items: BottomTab[], label: string }} props `label` is the translated landmark name
 */
export function BottomTabs({ items, label }) {
  useInstallStyles('bottom-tabs', css);
  return (
    <nav className="dq-tabbar" aria-label={label}>
      <ul className="dq-tabbar__list">
        {items.map((tab) => (
          <li className="dq-tabbar__item" key={tab.id}>
            {tab.to ? (
              <Link
                className="dq-tabbar__tab"
                to={tab.to}
                aria-current={tab.current ? 'page' : undefined}
              >
                <TabBody tab={tab} />
              </Link>
            ) : (
              <button
                type="button"
                className="dq-tabbar__tab"
                aria-haspopup="dialog"
                aria-expanded={tab.expanded ?? undefined}
                onClick={tab.onPress}
              >
                <TabBody tab={tab} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
