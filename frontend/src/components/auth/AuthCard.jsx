import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import icons from '../../data/icons.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { forgotPassword, getProviders } from '../../services/authService.js';
import { MESSAGES } from '../../constants/messages.js';
import { ROUTES } from '../../constants/routes.js';
import { CompassLogo, pubIcons } from '../public/publicIcons.jsx';

const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const strength = (p) => {
  let n = 0;
  if (p.length >= 8) n++; if (p.length >= 12) n++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) n++;
  if (/\d/.test(p) && /[A-Za-z]/.test(p)) n++;
  if (/[^A-Za-z0-9]/.test(p)) n++;
  return Math.min(4, n);
};
const strengthLabel = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];
const OAUTH_ERRORS = { provider: 'That sign-in method is not set up.', oauth: 'Sign-in with that provider failed. Please try again.', unverified: 'Your provider email address is not verified.', disabled: 'This account has been disabled. Contact an administrator.' };

function Field({ id, label, icon, error, ok, children, extra }) {
  return (
    <div className={`afield ${error ? 'has-error' : ''} ${ok ? 'is-ok' : ''}`}>
      <span className="aicon">{icons[icon]}</span>
      {children}
      <label htmlFor={id}>{label}</label>
      {extra}
      {ok && <span className="acheck">{icons.check}</span>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}

// The log-in / sign-up card. `portal` decides who it is for:
//   student -> Log in + Sign up (self registration creates a student)
//   admin   -> Log in only (administrator accounts are never self-registered)
function AuthCard({ portal = 'student', initialMode = 'login' }) {
  const { login, signup } = useAuth();
  const isAdmin = portal === 'admin', text = MESSAGES.portal[portal];
  const [mode, setMode] = useState(isAdmin ? 'login' : initialMode);
  const [params] = useSearchParams();
  const [providers, setProviders] = useState({}), [info, setInfo] = useState(null);
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', remember: true });
  const [touched, setTouched] = useState({});
  const [show, setShow] = useState(false), [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [wrongPortal, setWrongPortal] = useState(false), [shake, setShake] = useState(0);

  useEffect(() => { if (!isAdmin) getProviders().then(setProviders).catch(() => {}); }, [isAdmin]);
  useEffect(() => { const code = params.get('error'); if (code && OAUTH_ERRORS[code]) setError(OAUTH_ERRORS[code]); }, [params]);

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const touch = (k) => setTouched((t) => ({ ...t, [k]: true }));
  const sg = mode === 'signup', fg = mode === 'forgot';
  const errs = useMemo(() => ({
    name: sg && (f.name.trim().length < 2 ? 'Enter your full name' : ''),
    email: !EMAIL.test(f.email.trim()) ? 'Enter a valid email address' : '',
    password: sg ? (f.password.length < 8 ? 'Use at least 8 characters' : !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password) ? 'Add at least one letter and one number' : '') : (f.password ? '' : 'Enter your password'),
    confirm: sg && (f.confirm !== f.password ? 'Passwords do not match' : ''),
  }), [f, sg]);
  const valid = !errs.name && !errs.email && (fg || (!errs.password && !errs.confirm));
  const shown = (k) => (touched[k] && errs[k]) || '';
  const okField = (k) => touched[k] && !errs[k] && f[k];

  const submit = async (e) => {
    e.preventDefault(); setTouched({ name: true, email: true, password: true, confirm: true });
    if (!valid) { setShake((n) => n + 1); return; }
    setBusy(true); setError(''); setWrongPortal(false);
    if (fg) { try { setInfo(await forgotPassword(f.email.trim())); } catch (err) { setError(err.message); } setBusy(false); return; }
    try { sg ? await signup(f.name.trim(), f.email.trim(), f.password) : await login(f.email.trim(), f.password, f.remember, portal); }
    catch (err) { setError(err.errors ? err.errors.join(' ') : err.message); setWrongPortal(err.status === 403 && /Portal/.test(err.message)); setShake((n) => n + 1); setBusy(false); }
  };
  const switchMode = (m) => { setMode(m); setError(''); setInfo(null); setTouched({}); setWrongPortal(false); };
  const other = isAdmin ? { to: ROUTES.studentPortal, label: MESSAGES.portal.student.name } : { to: ROUTES.adminPortal, label: MESSAGES.portal.admin.name };

  return (
    <div className="auth-card" key={shake} data-shake={error || shake > 0 ? 'y' : 'n'} data-portal={portal}>
      {!fg && (isAdmin
        ? <div className="portal-badge"><span>{pubIcons.shieldCheck}</span>{text.name}</div>
        : <div className="auth-tabs" role="tablist">
            <span className="tab-slider" style={{ transform: sg ? 'translateX(100%)' : 'none' }}></span>
            <button type="button" role="tab" aria-selected={!sg} onClick={() => switchMode('login')}>Log In</button>
            <button type="button" role="tab" aria-selected={sg} onClick={() => switchMode('signup')}>Sign Up</button>
          </div>)}
      {!isAdmin && !fg && <p className="portal-line"><span>{pubIcons.cap}</span>{text.name}</p>}
      <h2>{fg ? 'Reset your password' : sg ? 'Create your account' : text.welcome}</h2>
      <p className="muted">{fg ? 'Enter your email and we will send you a reset link.' : sg ? 'It takes less than a minute.' : text.hint}</p>
      {info && <div className="alert good" role="status">If an account exists for that email, a reset link has been sent.{info.devLink && <> <b>Development mode</b> (no email server): <a href={info.devLink}>open the reset link</a>.</>}</div>}
      {error && <div className="alert bad auth-error" role="alert">{error}{wrongPortal && <> <Link className="text-link" to={other.to}>Go to the {other.label}</Link></>}</div>}
      <form onSubmit={submit} noValidate>
        {sg && (
          <Field id="a-name" label="Full name" icon="user" error={shown('name')} ok={okField('name')}>
            <input id="a-name" type="text" placeholder=" " autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} onBlur={() => touch('name')} />
          </Field>
        )}
        <Field id="a-email" label="Email address" icon="mail" error={shown('email')} ok={okField('email')}>
          <input id="a-email" type="email" placeholder=" " autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} onBlur={() => touch('email')} />
        </Field>
        {!fg && <Field id="a-pass" label="Password" icon="lock" error={shown('password')} ok={sg && okField('password')} extra={<button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? icons.eyeoff : icons.eye}</button>}>
          <input id="a-pass" type={show ? 'text' : 'password'} placeholder=" " autoComplete={sg ? 'new-password' : 'current-password'} value={f.password}
            onChange={(e) => set('password', e.target.value)} onBlur={() => touch('password')} onKeyUp={(e) => setCaps(e.getModifierState && e.getModifierState('CapsLock'))} />
        </Field>}
        {caps && <p className="caps-warn">Caps Lock is on</p>}
        {sg && (
          <>
            <div className="meter" aria-live="polite"><div className="bars">{[1, 2, 3, 4].map((i) => <i key={i} className={strength(f.password) >= i ? `on s${strength(f.password)}` : ''}></i>)}</div><span>{f.password ? strengthLabel[strength(f.password)] : 'Use 8+ characters with letters and numbers'}</span></div>
            <Field id="a-conf" label="Confirm password" icon="lock" error={shown('confirm')} ok={okField('confirm')}>
              <input id="a-conf" type={show ? 'text' : 'password'} placeholder=" " autoComplete="new-password" value={f.confirm} onChange={(e) => set('confirm', e.target.value)} onBlur={() => touch('confirm')} />
            </Field>
          </>
        )}
        {!sg && !fg && (
          <div className="auth-row">
            <label className="remember"><input type="checkbox" checked={f.remember} onChange={(e) => set('remember', e.target.checked)} /> Keep me logged in for 30 days</label>
            <button type="button" className="text-link as-button" onClick={() => switchMode('forgot')}>Forgot password?</button>
          </div>
        )}
        <button type="submit" className="btn-primary auth-submit" disabled={busy}>{busy ? <span className="spinner small"></span> : null}{busy ? 'Please wait...' : fg ? 'Send reset link' : sg ? 'Create account' : isAdmin ? 'Log In as Administrator' : 'Log In'}</button>
      </form>
      {!fg && !isAdmin && (providers.github || providers.google) && <div className="oauth-row">{providers.github && <a className="btn-ghost" href="/api/auth/oauth/github/start">Continue with GitHub</a>}{providers.google && <a className="btn-ghost" href="/api/auth/oauth/google/start">Continue with Google</a>}</div>}
      {fg && <p className="switch-line"><button type="button" className="text-link as-button" onClick={() => switchMode('login')}>Back to log in</button></p>}
      {!fg && !isAdmin && <p className="switch-line">{sg ? 'Already have an account?' : 'New to CareerCompass?'} <button type="button" className="text-link as-button" onClick={() => switchMode(sg ? 'login' : 'signup')}>{sg ? 'Log in' : 'Create an account'}</button></p>}
      {!fg && isAdmin && <p className="switch-line muted">Administrator accounts are not self-registered. Students: <Link className="text-link" to={ROUTES.studentPortal}>use the Student Portal</Link>.</p>}
      <p className="card-motto"><CompassLogo size={20} /> Plan • Learn • Achieve</p>
    </div>
  );
}

export default AuthCard;
