import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';

export function ResetPage() {
  const [q] = useSearchParams(), token = q.get('token') || '';
  const [pw, setPw] = useState(''), [again, setAgain] = useState(''), [msg, setMsg] = useState(''), [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); if (pw !== again) { setMsg('The passwords do not match'); return; }
    setBusy(true); setMsg('');
    try { await api('/api/auth/reset', { method: 'POST', body: { token, password: pw } }); setDone(true); } catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  return (
    <div className="login-wrap"><div className="card login-card">
      <h1>Choose a new password</h1>
      {done ? <><p>Your password was changed. You can log in now.</p><Link to="/login" className="btn-primary">Log in</Link></> : !token ? <p className="alert bad">This reset link is incomplete. Request a new one.</p> : (
        <form onSubmit={submit}>
          {msg && <div className="alert bad" role="alert">{msg}</div>}
          <label className="field"><span>New password (8+ characters, letters and numbers)</span><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
          <label className="field"><span>Repeat new password</span><input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} /></label>
          <button type="submit" className="btn-primary" disabled={busy || pw.length < 8}>{busy ? 'Saving...' : 'Change password'}</button>
        </form>)}
      <Link to="/login" className="text-link">Back to log in</Link>
    </div></div>
  );
}

export function VerifiedPage() {
  const [q] = useSearchParams(), bad = q.get('error');
  return (
    <div className="login-wrap"><div className="card login-card">
      <h1>{bad ? 'Link expired' : 'Email verified'}</h1>
      <p>{bad ? 'That verification link is invalid or has expired. Log in and request a new one from the banner at the top.' : 'Thank you. Your email address is confirmed.'}</p>
      <Link to="/" className="btn-primary">Continue</Link>
    </div></div>
  );
}
