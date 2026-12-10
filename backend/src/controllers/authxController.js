// Email verification, password reset and GitHub / Google sign-in (OAuth works only when the keys are set in backend/.env).
const crypto = require('crypto');
const env = require('../config/env');
const { db } = require('../config/database');
const { bad } = require('../utils/response');
const { hashPassword, passwordProblem } = require('../utils/password');
const { startSession, parseCookies } = require('../utils/session');
const { EMAIL } = require('../validators/authValidators');
const { makeUsername } = require('../services/userService');
const { makeToken, useToken, sendVerification, devMode } = require('../services/tokenService');
const mail = require('../services/mailerService');

exports.sendVerificationEmail = async (req, res) => {
  if (req.user.email_verified) return res.json({ ok: true, already: true });
  const link = await sendVerification(req.user);
  res.json({ ok: true, devLink: devMode() ? link : undefined });
};

exports.verifyEmail = async (req, res) => {
  const uid = await useToken(req.query.token, 'verify');
  if (uid) await db.query('UPDATE users SET email_verified = 1 WHERE id = ?', [uid]);
  res.redirect(uid ? '/#/verified' : '/#/verified?error=1');
};

exports.forgotPassword = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase(); let devLink;
  if (EMAIL.test(email)) {
    const [r] = await db.query('SELECT id, name, email FROM users WHERE email = ?', [email]);
    if (r.length) {
      const link = `${env.baseUrl}/#/reset?token=${await makeToken(r[0].id, 'reset', 60)}`;
      await mail.sendMail({ to: r[0].email, subject: 'Reset your CareerCompass password', text: `Hi ${r[0].name},\n\nChoose a new password: ${link}\n\nThe link works for 1 hour. If you did not ask for this, ignore this email.` });
      if (devMode()) devLink = link;
    }
  }
  res.json({ ok: true, devLink }); // same answer whether or not the email exists
};

exports.resetPassword = async (req, res) => {
  const pp = passwordProblem(req.body.password); if (pp) return bad(res, pp);
  const uid = await useToken(req.body.token, 'reset');
  if (!uid) return bad(res, 'This reset link is invalid or has expired. Request a new one.', 400);
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(req.body.password), uid]);
  await db.query('DELETE FROM sessions WHERE user_id = ?', [uid]);
  res.json({ ok: true });
};

// ----- OAuth -----
const PROVIDERS = {
  github: { id: 'GITHUB_CLIENT_ID', secret: 'GITHUB_CLIENT_SECRET', auth: 'https://github.com/login/oauth/authorize', scope: 'read:user user:email', token: 'https://github.com/login/oauth/access_token' },
  google: { id: 'GOOGLE_CLIENT_ID', secret: 'GOOGLE_CLIENT_SECRET', auth: 'https://accounts.google.com/o/oauth2/v2/auth', scope: 'openid email profile', token: 'https://oauth2.googleapis.com/token' },
};
const enabled = (k) => !!(process.env[PROVIDERS[k].id] && process.env[PROVIDERS[k].secret]);
const redirectUri = (k) => `${env.baseUrl}/api/auth/oauth/${k}/callback`;

exports.providers = (req, res) => res.json({ github: enabled('github'), google: enabled('google') });

exports.oauthStart = (req, res) => {
  const k = req.params.p; if (!PROVIDERS[k] || !enabled(k)) return res.redirect('/#/student?error=provider');
  const state = crypto.randomBytes(16).toString('hex'), cfg = PROVIDERS[k];
  res.setHeader('Set-Cookie', `sp_oauth=${state}; HttpOnly; SameSite=Lax; Path=/api/auth/oauth; Max-Age=600`);
  const q = new URLSearchParams({ client_id: process.env[cfg.id], redirect_uri: redirectUri(k), scope: cfg.scope, state, ...(k === 'google' ? { response_type: 'code', prompt: 'select_account' } : {}) });
  res.redirect(cfg.auth + '?' + q);
};

exports.oauthCallback = async (req, res) => {
  const k = req.params.p, fail = () => res.redirect('/#/student?error=oauth');
  if (!PROVIDERS[k] || !enabled(k) || !req.query.code) return fail();
  if (parseCookies(req.headers.cookie).sp_oauth !== req.query.state) return fail();
  try {
    const cfg = PROVIDERS[k], body = new URLSearchParams({ client_id: process.env[cfg.id], client_secret: process.env[cfg.secret], code: req.query.code, redirect_uri: redirectUri(k), ...(k === 'google' ? { grant_type: 'authorization_code' } : {}) });
    const tk = await (await fetch(cfg.token, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body })).json();
    if (!tk.access_token) return fail();
    const h = { Authorization: 'Bearer ' + tk.access_token, Accept: 'application/json', 'User-Agent': 'CareerCompass' };
    let email, name, verified;
    if (k === 'github') {
      const u = await (await fetch('https://api.github.com/user', { headers: h })).json(), em = await (await fetch('https://api.github.com/user/emails', { headers: h })).json();
      const pe = (Array.isArray(em) ? em : []).find((e) => e.primary && e.verified); email = pe && pe.email; name = u.name || u.login; verified = !!pe;
    } else {
      const u = await (await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: h })).json(); email = u.email; name = u.name; verified = u.email_verified === true;
    }
    if (!email || !verified) return res.redirect('/#/student?error=unverified');
    email = email.toLowerCase();
    let [r] = await db.query('SELECT id, is_active FROM users WHERE email = ?', [email]), uid;
    if (r.length) {
      if (!r[0].is_active) return res.redirect('/#/student?error=disabled');
      uid = r[0].id; await db.query('UPDATE users SET email_verified = 1 WHERE id = ?', [uid]);
    } else {
      [r] = await db.query('INSERT INTO users (name, email, password_hash, username, email_verified, auth_provider) VALUES (?, ?, ?, ?, 1, ?)', [String(name || email.split('@')[0]).slice(0, 60), email, await hashPassword(crypto.randomBytes(24).toString('hex')), makeUsername(name, crypto), k]);
      uid = r.insertId;
    }
    await startSession(req, res, uid, true); res.redirect('/');
  } catch (e) { console.error('oauth: ' + e.message); fail(); }
};
