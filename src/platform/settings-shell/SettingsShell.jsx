import { useBreakpoint } from '@/platform/responsive/useBreakpoint.js';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import SettingsNav from './SettingsNav.jsx';
import css from './settings.css?dq';

/** @param {{ children: import('react').ReactNode, active: string }} props */
export default function SettingsShell({ children, active }) {
  useInstallStyles('settings-shell', css);
  const phone = useBreakpoint() === 'phone';
  return (
    <div className="dq-settings" data-phone={phone ? '' : undefined}>
      <SettingsNav active={active} />
      <div className="dq-settings__content">{children}</div>
    </div>
  );
}
