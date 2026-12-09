import { OutletSlotsProvider, selectSession, useSelector, useT } from '@/platform';
import { lazy, Suspense } from 'react';
import { Loading } from './Loading.jsx';

// The screens load on first need: a signed-in host never pays for the sign-in form.
const SignIn = lazy(() => import('./screens.jsx').then((m) => ({ default: m.SignIn })));
const Blocked = lazy(() => import('./screens.jsx').then((m) => ({ default: m.Blocked })));
const NoAccess = lazy(() => import('./screens.jsx').then((m) => ({ default: m.NoAccess })));

const SLOTS = {
  forbidden: <NoAccess />,
  unauthenticated: <NoAccess />,
  no_workspace: <NoAccess />,
};

/** @param {{ service: import('./session-service.js').SessionService, session: any }} props */
function Bar({ service, session }) {
  const t = useT();
  return (
    <div className="dq-auth-bar">
      <span className="dq-auth-who">
        {t('auth.gate.signed_in_as', { email: session.user?.email })}
      </span>
      {service.hostManaged() ? null : (
        <button type="button" className="dq-btn" onClick={() => void service.signOut()}>
          {t('auth.gate.sign_out')}
        </button>
      )}
    </div>
  );
}

/**
 * Renders the sign-in or no-access screen until a session exists, else the app. Forbidden routes fill the
 * router outlet with NoAccess. @param {{ service: import('./session-service.js').SessionService, children?: import('react').ReactNode }} props
 */
export function AuthGate({ service, children }) {
  const session = useSelector(selectSession);
  return (
    <Suspense fallback={<Loading />}>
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
      <Bar service={service} session={session} />
      <div className="dq-auth-body">
        <OutletSlotsProvider value={SLOTS}>{children}</OutletSlotsProvider>
      </div>
    </div>
  );
}
