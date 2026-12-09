import { OutletSlotsProvider, selectSession, useSelector } from '@/platform';
import { lazy, Suspense } from 'react';

// The screens load on first need: a signed-in host never pays for the sign-in form.
const SignIn = lazy(() => import('./screens.jsx').then((m) => ({ default: m.SignIn })));
const Blocked = lazy(() => import('./screens.jsx').then((m) => ({ default: m.Blocked })));
const Loading = lazy(() => import('./screens.jsx').then((m) => ({ default: m.Loading })));
const Bar = lazy(() => import('./screens.jsx').then((m) => ({ default: m.Bar })));
const NoAccess = lazy(() => import('./screens.jsx').then((m) => ({ default: m.NoAccess })));

const SLOTS = {
  forbidden: <NoAccess />,
  unauthenticated: <NoAccess />,
  no_workspace: <NoAccess />,
};

/**
 * Renders the sign-in or no-access screen until a session exists, else the app. Forbidden routes fill the
 * router outlet with NoAccess. @param {{ service: import('./session-service.js').SessionService, children?: import('react').ReactNode }} props
 */
export function AuthGate({ service, children }) {
  const session = useSelector(selectSession);
  return (
    <Suspense fallback={null}>
      <Gate service={service} session={session}>
        {children}
      </Gate>
    </Suspense>
  );
}

/** @param {{ service: import('./session-service.js').SessionService, session: any, children?: import('react').ReactNode }} props */
function Gate({ service, session, children }) {
  if (session.status === 'booting') return <Loading />;
  if (session.status === 'signed_out') return <SignIn service={service} />;
  if (session.status === 'blocked_auth') return <Blocked service={service} />;
  if (session.status === 'no_access') return <NoAccess service={service} whole />;
  return (
    <div className="dq-auth-frame">
      <Suspense fallback={null}>
        <Bar service={service} session={session} />
      </Suspense>
      <div className="dq-auth-body">
        <OutletSlotsProvider value={SLOTS}>{children}</OutletSlotsProvider>
      </div>
    </div>
  );
}
