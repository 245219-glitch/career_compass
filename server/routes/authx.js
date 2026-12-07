// Email verification, password reset and GitHub / Google sign-in.
module.exports = (c) => {
  const { app, wrap, bad, limit, byUser, requireAuth, sha, crypto } = c, mail = require('../lib/mailer');
  const BASE = () => (process.env.BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
  const dev = () => !mail.smtpConfigured() && process.env.NODE_ENV !== 'production';
  async function makeToken(userId, type, minutes) {
    const tok = crypto.randomBytes(32).toString('base64url');
    await c.db.query('DELETE FROM auth_tokens WHERE user_id = ? AND type = ? AND used_at IS NULL', [userId, type]);
    await c.db.query('INSERT INTO auth_tokens (user_id, type, token_hash, expires_at) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))', [userId, type, sha(tok), minutes]);
    return tok;
  }
  async function useToken(raw, type) {
    const [r] = await c.db.query('SELECT id, user_id FROM auth_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND expires_at > NOW()', [sha(String(raw || '')), type]);
    if (!r.length) return null;
    await c.db.query('UPDATE auth_tokens SET used_at = NOW() WHERE id = ?', [r[0].id]); return r[0].user_id;
  }
  c.sendVerification = async (user) => {
    const link = `${BASE()}/api/auth/verify?token=${await makeToken(user.id, 'verify', 1440)}`;
    await mail.sendMail({ to: user.email, subject: 'Verify your CareerCompass email', text: `Hi ${user.name},\n\nConfirm your email address: ${link}\n\nThe link works for 24 hours.` });
    return link;
  };

  app.post('/api/auth/verify/send', requireAuth, limit('verify-send', 3, 3600e3, byUser, 'Too many verification emails. Try again later.'), wrap(async (req, res) => {
    if (req.user.email_verified) return res.json({ ok: true, already: true });
    const link = await c.sendVerification(req.user);
    res.json({ ok: true, devLink: dev() ? link : undefined });
  }));
  app.get('/api/auth/verify', wrap(async (req, res) => {
    const uid = await useToken(req.query.token, 'verify');
    if (uid) await c.db.query('UPDATE users SET email_verified = 1 WHERE id = ?', [uid]);
    res.redirect(uid ? '/#/verified' : '/#/verified?error=1');
  }));
  app.post('/api/auth/forgot', limit('forgot-ip', 5, 3600e3), wrap(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase(); let devLink;
    if (c.EMAIL.test(email)) {
      const [r] = await c.db.query('SELECT id, name, email FROM users WHERE email = ?', [email]);
      if (r.length) {
        const link = `${BASE()}/#/reset?token=${await makeToken(r[0].id, 'reset', 60)}`;
        await mail.sendMail({ to: r[0].email, subject: 'Reset your CareerCompass password', text: `Hi ${r[0].name},\n\nChoose a new password: ${link}\n\nThe link works for 1 hour. If you did not ask for this, ignore this email.` });
        if (dev()) devLink = link;
      }
    }
    res.json({ ok: true, devLink }); // same answer whether or not the email exists
  }));
  app.post('/api/auth/reset', limit('reset-ip', 10, 3600e3), wrap(async (req, res) => {
    const pp = c.passwordProblem(req.body.password); if (pp) return bad(res, pp);
    const uid = await useToken(req.body.token, 'reset');
    if (!uid) return bad(res, 'This reset link is invalid or has expired. Request a new one.', 400);
    await c.db.query('UPDATE users SET password_hash = ? WHERE id = ?', [await c.hashPassword(req.body.password), uid]);
    await c.db.query('DELETE FROM sessions WHERE user_id = ?', [uid]);
    res.json({ ok: true });
  }));

  // ----- OAuth (enabled only when the client id/secret are set in the environment) -----
  const P = {
    github: { id: 'GITHUB_CLIENT_ID', secret: 'GITHUB_CLIENT_SECRET', auth: 'https://github.com/login/oauth/authorize', scope: 'read:user user:email', token: 'https://github.com/login/oauth/access_token' },
    google: { id: 'GOOGLE_CLIENT_ID', secret: 'GOOGLE_CLIENT_SECRET', auth: 'https://accounts.google.com/o/oauth2/v2/auth', scope: 'openid email profile', token: 'https://oauth2.googleapis.com/token' },
  };
  const on = (k) => !!(process.env[P[k].id] && process.env[P[k].secret]);
  app.get('/api/auth/providers', (req, res) => res.json({ github: on('github'), google: on('google') }));
  const redirect = (k) => `${BASE()}/api/auth/oauth/${k}/callback`;
  app.get('/api/auth/oauth/:p/start', limit('oauth', 30, 600e3), (req, res) => {
    const k = req.params.p; if (!P[k] || !on(k)) return res.redirect('/#/login?error=provider');
    const st = crypto.randomBytes(16).toString('hex'), cfg = P[k];
    res.setHeader('Set-Cookie', `sp_oauth=${st}; HttpOnly; SameSite=Lax; Path=/api/auth/oauth; Max-Age=600`);
    const q = new URLSearchParams({ client_id: process.env[cfg.id], redirect_uri: redirect(k), scope: cfg.scope, state: st, ...(k === 'google' ? { response_type: 'code', prompt: 'select_account' } : {}) });
    res.redirect(cfg.auth + '?' + q);
  });
  app.get('/api/auth/oauth/:p/callback', wrap(async (req, res) => {
    const k = req.params.p, fail = () => res.redirect('/#/login?error=oauth');
    if (!P[k] || !on(k) || !req.query.code) return fail();
    if (c.cookies(req.headers.cookie).sp_oauth !== req.query.state) return fail();
    try {
      const cfg = P[k], body = new URLSearchParams({ client_id: process.env[cfg.id], client_secret: process.env[cfg.secret], code: req.query.code, redirect_uri: redirect(k), ...(k === 'google' ? { grant_type: 'authorization_code' } : {}) });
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
      if (!email || !verified) return res.redirect('/#/login?error=unverified');
      email = email.toLowerCase();
      let [r] = await c.db.query('SELECT id FROM users WHERE email = ?', [email]), uid;
      if (r.length) { uid = r[0].id; await c.db.query('UPDATE users SET email_verified = 1 WHERE id = ?', [uid]); }
      else {
        const base = (String(name || 'user').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20) || 'user'), uname = base + '_' + crypto.randomBytes(2).toString('hex');
        [r] = await c.db.query('INSERT INTO users (name, email, password_hash, username, email_verified, auth_provider) VALUES (?, ?, ?, ?, 1, ?)', [String(name || email.split('@')[0]).slice(0, 60), email, await c.hashPassword(crypto.randomBytes(24).toString('hex')), uname, k]); uid = r.insertId;
      }
      await c.promoteAdmin(uid, email);
      await c.startSession(req, res, uid, true); res.redirect('/');
    } catch (e) { console.error('oauth: ' + e.message); fail(); }
  }));
};
