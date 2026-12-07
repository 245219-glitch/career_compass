import { useEffect, useMemo, useRef, useState } from 'react';
import icons from '../data/icons.jsx';
import { themes } from '../data/themes.js';
import { applySettings, applySavedSettings } from '../utils/theme.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../utils/api.js';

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

// Floating resume mock-ups for the hero panel
function MiniResume({ kind }) {
  return (
    <div className={`mini-resume mr-${kind}`}>
      <div className="mr-head"><i className="mr-photo"></i><div><b></b><u></u></div></div>
      <div className="mr-body"><span></span><span></span><span className="short"></span><em></em><span></span><span className="short"></span></div>
    </div>
  );
}

function Field({ id, label, icon, error, ok, children }) {
  return (
    <div className={`afield ${error ? 'has-error' : ''} ${ok ? 'is-ok' : ''}`}>
      <span className="aicon">{icons[icon]}</span>
      {children}
      <label htmlFor={id}>{label}</label>
      {ok && <span className="acheck">{icons.check}</span>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}

function AuthPage({ initial = 'login' }) {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState(initial);
  const [providers, setProviders] = useState({}), [info, setInfo] = useState(null);
  useEffect(() => { api('/api/auth/providers').then(setProviders).catch(() => {}); }, []);
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', remember: true });
  const [touched, setTouched] = useState({});
  const [show, setShow] = useState(false), [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [shake, setShake] = useState(0);
  const heroRef = useRef(null);
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'cappuccino');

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
  const show_ = (k) => (touched[k] && errs[k]) || '';
  const ok_ = (k) => touched[k] && !errs[k] && f[k];

  const submit = async (e) => {
    e.preventDefault(); setTouched({ name: true, email: true, password: true, confirm: true });
    if (!valid) { setShake((n) => n + 1); return; }
    setBusy(true); setError('');
    if (fg) { try { const r = await api('/api/auth/forgot', { method: 'POST', body: { email: f.email.trim() } }); setInfo(r); } catch (err) { setError(err.message); } setBusy(false); return; }
    try { sg ? await signup(f.name.trim(), f.email.trim(), f.password) : await login(f.email.trim(), f.password, f.remember); }
    catch (err) { setError(err.errors ? err.errors.join(' ') : err.message); setShake((n) => n + 1); setBusy(false); }
  };
  const move = (e) => {
    const r = heroRef.current.getBoundingClientRect();
    heroRef.current.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    heroRef.current.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const switchMode = (m) => { setMode(m); setError(''); setInfo(null); setTouched({}); };
  const pickTheme = (id) => { setTheme(id); const s = applySavedSettings(); applySettings({ ...s, theme: id }); };

  return (
    <div className="auth-page">
      <section className="auth-hero" ref={heroRef} onMouseMove={move}>
        <div className="blob b1"></div><div className="blob b2"></div><div className="blob b3"></div>
        <div className="auth-brand"><span className="brand-mark">{icons.logo}</span><span>CareerCompass</span></div>
        <div className="auth-copy">
          <h1>Find the career your skills <em>already</em> point to.</h1>
          <p>Match your skills to careers, close the gaps, and track a single Career Readiness Score from 0 to 100.</p>
          <ul className="auth-points">
            <li><span>{icons.route}</span>Skills-to-career matching and roadmap</li>
            <li><span>{icons.portfolio}</span>Portfolio maker with live preview</li>
            <li><span>{icons.resume}</span>CV analyzer, job matching and interview prep</li>
            <li><span>{icons.shield}</span>Secure login with hashed passwords</li>
          </ul>
        </div>
        <div className="float-stage" aria-hidden="true">
          <div className="fl l1"><MiniResume kind="sidebar" /></div>
          <div className="fl l2"><MiniResume kind="banner" /></div>
          <div className="fl l3"><MiniResume kind="timeline" /></div>
        </div>
      </section>

      <section className="auth-side">
        <div className="auth-themes" role="group" aria-label="Choose a theme">
          {themes.map((t) => <button key={t.id} type="button" title={t.name} aria-label={`${t.name} theme`} aria-pressed={theme === t.id} className={theme === t.id ? 'dot on' : 'dot'} onClick={() => pickTheme(t.id)} style={{ background: `linear-gradient(135deg, ${t.colors[0]} 50%, ${t.colors[1]} 50%)` }}></button>)}
        </div>
        <div className="auth-card" key={shake} data-shake={error || shake > 0 ? 'y' : 'n'}>
          {!fg && <div className="auth-tabs" role="tablist">
            <span className="tab-slider" style={{ transform: sg ? 'translateX(100%)' : 'none' }}></span>
            <button type="button" role="tab" aria-selected={!sg} onClick={() => switchMode('login')}>Log in</button>
            <button type="button" role="tab" aria-selected={sg} onClick={() => switchMode('signup')}>Sign up</button>
          </div>}
          <h2>{fg ? 'Reset your password' : sg ? 'Create your account' : 'Welcome back'}</h2>
          <p className="muted">{fg ? 'Enter your email and we will send you a reset link.' : sg ? 'It takes less than a minute.' : 'Log in to continue with CareerCompass.'}</p>
          {info && <div className="alert good" role="status">If an account exists for that email, a reset link has been sent.{info.devLink && <> <b>Development mode</b> (no email server): <a href={info.devLink}>open the reset link</a>.</>}</div>}
          {error && <div className="alert bad auth-error" role="alert">{error}</div>}
          <form onSubmit={submit} noValidate>
            {sg && (
              <Field id="a-name" label="Full name" icon="user" error={show_('name')} ok={ok_('name')}>
                <input id="a-name" type="text" placeholder=" " autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} onBlur={() => touch('name')} />
              </Field>
            )}
            <Field id="a-email" label="Email address" icon="mail" error={show_('email')} ok={ok_('email')}>
              <input id="a-email" type="email" placeholder=" " autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} onBlur={() => touch('email')} />
            </Field>
            {!fg && <Field id="a-pass" label="Password" icon="lock" error={show_('password')} ok={sg && ok_('password')}>
              <input id="a-pass" type={show ? 'text' : 'password'} placeholder=" " autoComplete={sg ? 'new-password' : 'current-password'} value={f.password}
                onChange={(e) => set('password', e.target.value)} onBlur={() => touch('password')} onKeyUp={(e) => setCaps(e.getModifierState && e.getModifierState('CapsLock'))} />
              <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? icons.eyeoff : icons.eye}</button>
            </Field>}
            {caps && <p className="caps-warn">Caps Lock is on</p>}
            {sg && (
              <>
                <div className="meter" aria-live="polite"><div className="bars">{[1, 2, 3, 4].map((i) => <i key={i} className={strength(f.password) >= i ? `on s${strength(f.password)}` : ''}></i>)}</div><span>{f.password ? strengthLabel[strength(f.password)] : 'Use 8+ characters with letters and numbers'}</span></div>
                <Field id="a-conf" label="Confirm password" icon="lock" error={show_('confirm')} ok={ok_('confirm')}>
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
            <button type="submit" className="btn-primary auth-submit" disabled={busy}>{busy ? <span className="spinner small"></span> : null}{busy ? 'Please wait...' : fg ? 'Send reset link' : sg ? 'Create account' : 'Log in'}</button>
          </form>
          {sg && <button type="button" className="text-link as-button sample-fill" onClick={() => { set('name', 'Sample Student'); set('email', 'student@example.com'); setTouched((t) => ({ ...t, name: true, email: true })); }}>Fill sample name and email</button>}
          {!fg && (providers.github || providers.google) && <div className="oauth-row">{providers.github && <a className="btn-ghost" href="/api/auth/oauth/github/start">Continue with GitHub</a>}{providers.google && <a className="btn-ghost" href="/api/auth/oauth/google/start">Continue with Google</a>}</div>}
          {fg ? <p className="switch-line"><button type="button" className="text-link as-button" onClick={() => switchMode('login')}>Back to log in</button></p> : null}
          <p className="switch-line" hidden={fg}>{sg ? 'Already have an account?' : 'New to CareerCompass?'} <button type="button" className="text-link as-button" onClick={() => switchMode(sg ? 'login' : 'signup')}>{sg ? 'Log in' : 'Create an account'}</button></p>
          <p className="footnote">Passwords are hashed on the server and never stored in plain text. Too many wrong attempts will pause logging in for a few minutes.</p>
        </div>
      </section>
    </div>
  );
}

export default AuthPage;
