// The lazy chunk of the shell menus (F26-U54). `top` is the workspace menu plus everything that has no place of
// its own (shortcuts, command entries, dialogs); `bottom` is the user menu.
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import { HelpMenu } from './HelpMenu.jsx';
import { LogoutPrompt } from './LogoutPrompt.jsx';
import { MenusHost } from './MenusHost.jsx';
import { UserMenu } from './UserMenu.jsx';
import { WorkspaceMenu } from './WorkspaceMenu.jsx';
import { WorkspaceSwitcher } from './WorkspaceSwitcher.jsx';
import { isStaff } from './model.js';
import menusCss from './menus.css?dq';

/** `host` is the shortcuts, command entries and dialogs alone, `workspace` the workspace menu alone and `items` the customer help and profile menus alone: the phone layout mounts the host once and the menus inside its drawer.
 * @param {{ kind: 'top' | 'bottom' | 'help' | 'customer' | 'host' | 'workspace' | 'items', commands?: import('@/platform/command/registry.js').CommandRegistry, settingsTo?: string | null }} props */
export default function Menus({ kind, commands, settingsTo }) {
  const session = useSelector(selectSession);
  if (session?.status !== 'ready') return null;
  const staff = isStaff(session.memberType);
  if (kind === 'help' && commands)
    return <HelpMenu session={session} staff={staff} commands={commands} />;
  if (kind === 'bottom') return <UserMenu session={session} staff={staff} />;
  if (kind === 'host' || kind === 'workspace' || kind === 'items')
    return (
      <Part
        kind={kind}
        session={session}
        staff={staff}
        commands={commands}
        settingsTo={settingsTo}
      />
    );
  if (kind === 'customer' && commands) return <Customer session={session} commands={commands} />;
  return <Top session={session} staff={staff} commands={commands} settingsTo={settingsTo} />;
}

/** Owns the stylesheet of both menus (installed once). @param {{ session: any, staff: boolean, commands?: import('@/platform/command/registry.js').CommandRegistry, settingsTo?: string | null }} props */
function Top({ session, staff, commands, settingsTo }) {
  useInstallStyles('menus', menusCss);
  return (
    <>
      <MenusHost session={session} staff={staff} commands={commands} settingsTo={settingsTo} />
      {staff ? <WorkspaceMenu session={session} settingsTo={settingsTo} /> : null}
      <WorkspaceSwitcher session={session} />
      <LogoutPrompt />
    </>
  );
}

/** Help and profile menus of the customer top bar, with the host and dialogs they need (no sidebar renders `Top`).
 * @param {{ session: any, commands: import('@/platform/command/registry.js').CommandRegistry }} props */
function Customer({ session, commands }) {
  useInstallStyles('menus', menusCss);
  return (
    <>
      <MenusHost session={session} staff={false} commands={commands} />
      <HelpMenu session={session} staff={false} commands={commands} />
      <UserMenu session={session} staff={false} placement="bottom end" />
      <LogoutPrompt />
    </>
  );
}

/** @param {{ kind: 'host' | 'workspace' | 'items', session: any, staff: boolean, commands?: import('@/platform/command/registry.js').CommandRegistry, settingsTo?: string | null }} props */
function Part({ kind, session, staff, commands, settingsTo }) {
  useInstallStyles('menus', menusCss);
  if (kind === 'workspace')
    return staff ? <WorkspaceMenu session={session} settingsTo={settingsTo} /> : null;
  if (kind === 'items')
    return commands ? (
      <>
        <HelpMenu session={session} staff={false} commands={commands} />
        <UserMenu session={session} staff={false} placement="bottom end" />
      </>
    ) : null;
  return (
    <>
      <MenusHost session={session} staff={staff} commands={commands} settingsTo={settingsTo} />
      <WorkspaceSwitcher session={session} />
      <LogoutPrompt />
    </>
  );
}
