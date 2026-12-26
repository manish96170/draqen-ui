import SettingsShell from './SettingsShell.jsx';

/** @param {import('react').ComponentType<any>} Page */
export function wrapSettingsPage(Page) {
  return function SettingsPage() {
    return (
      <SettingsShell>
        <Page />
      </SettingsShell>
    );
  };
}
