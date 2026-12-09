import { useEffect, useRef, useState } from 'react';
import { Link, useInstallStyles, useT } from '@/platform';
import screensCss from './screens.css?dq';

/** Moves focus to the heading when a screen appears, so screen readers announce the change. */
function useHeadingFocus() {
  const ref = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  useEffect(() => ref.current?.focus(), []);
  return ref;
}

/** @param {{ title: string, children?: import('react').ReactNode }} props */
function Card({ title, children }) {
  useInstallStyles('auth-screens', screensCss);
  const ref = useHeadingFocus();
  return (
    <section className="dq-auth-card" aria-labelledby="dq-auth-title">
      <h1 id="dq-auth-title" className="dq-auth-title" tabIndex={-1} ref={ref}>
        {title}
      </h1>
      {children}
    </section>
  );
}

/** @param {{ message: string | null }} props */
const Alert = ({ message }) => (
  <p className="dq-auth-error" role="alert">
    {message}
  </p>
);

/** @param {import('./session-service.js').SessionService} service */
function useSignIn(service) {
  const [email, setEmail] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (/** @type {import('react').FormEvent} */ e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await service.signIn(email);
    setBusy(false);
    setFailed(!ok);
  };
  return { email, setEmail, failed, busy, submit };
}

/** Mock sign-in: the email picks the outcome (see mock-provider.js). @param {{ service: import('./session-service.js').SessionService }} props */
export function SignIn({ service }) {
  const t = useT();
  const { email, setEmail, failed, busy, submit } = useSignIn(service);
  return (
    <div className="dq-auth-screen">
      <Card title={t('auth.gate.sign_in_title')}>
        <form className="dq-auth-form" onSubmit={submit} noValidate>
          <label className="dq-auth-label" htmlFor="dq-auth-email">
            {t('auth.gate.email_label')}
          </label>
          <input
            id="dq-auth-email"
            className="dq-auth-input"
            type="email"
            autoComplete="email"
            required
            value={email}
            aria-invalid={failed}
            aria-describedby="dq-auth-hint"
            onChange={(e) => setEmail(e.target.value)}
          />
          <p id="dq-auth-hint" className="dq-auth-hint">
            {t('auth.gate.demo_hint')}
          </p>
          {failed ? <Alert message={t('auth.gate.email_invalid')} /> : null}
          <button type="submit" className="dq-btn" disabled={busy}>
            {t('auth.gate.continue')}
          </button>
        </form>
      </Card>
    </div>
  );
}

/** The host owns the session and has none to give. @param {{ service: import('./session-service.js').SessionService }} props */
export function Blocked({ service }) {
  const t = useT();
  return (
    <div className="dq-auth-screen">
      <Card title={t('auth.gate.blocked_title')}>
        <p className="dq-auth-text">{t('auth.gate.blocked_body')}</p>
        <button type="button" className="dq-btn" onClick={() => void service.start()}>
          {t('auth.gate.retry')}
        </button>
      </Card>
    </div>
  );
}

/** Shown in place of a forbidden page, or for a user without a workspace. @param {{ service?: import('./session-service.js').SessionService | null, whole?: boolean }} props */
export function NoAccess({ service = null, whole = false }) {
  const t = useT();
  const body = (
    <Card title={t('auth.noaccess.title')}>
      <p className="dq-auth-text">{t('auth.noaccess.body')}</p>
      {whole && service && !service.hostManaged() ? (
        <button type="button" className="dq-btn" onClick={() => void service.signOut()}>
          {t('auth.gate.sign_out')}
        </button>
      ) : (
        <Link to="/" className="dq-auth-link">
          {t('auth.noaccess.home')}
        </Link>
      )}
    </Card>
  );
  return <div className="dq-auth-screen">{body}</div>;
}

/** @param {{ service: import('./session-service.js').SessionService, session: any }} props */
export function Bar({ service, session }) {
  const t = useT();
  useInstallStyles('auth-screens', screensCss);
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

export function Loading() {
  const t = useT();
  useInstallStyles('auth-screens', screensCss);
  return (
    <p className="dq-auth-loading" role="status">
      {t('auth.gate.loading')}
    </p>
  );
}
