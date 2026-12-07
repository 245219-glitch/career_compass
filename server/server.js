// CareerCompass server: accounts (scrypt + cookie sessions) in MySQL, role-based access, and the embedded Folio Studio portfolio maker.
// Login, sessions, hardening and rate limiting are the SkillPath server's, trimmed to what CareerCompass needs.
// Optional settings file (server/.env): DB_USER, DB_PASSWORD, DB_HOST, PORT, TRUST_PROXY, ADMIN_EMAIL
try {
  require('fs').readFileSync(require('path').join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach((l) => {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (e) { /* no .env file */ }
const express = require('express'), mysql = require('mysql2/promise');
const crypto = require('crypto'), path = require('path'), fs = require('fs'), { promisify } = require('util');
const folio = require('./folio');

const PORT = process.env.PORT || 5000, DBNAME = process.env.DB_NAME || 'careercompass_db';
const CFG = { host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '' };
const DIST = path.join(__dirname, '..', 'dist');
const scrypt = promisify(crypto.scrypt);
const app = express(); let db;
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1); // behind a reverse proxy, so IPs are real

// ---------- basic hardening ----------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use(express.json({ limit: '5mb' }));
app.use((req, res, next) => { console.log(`${new Date().toLocaleTimeString()}  ${req.method.padEnd(6)} ${req.url.split('?')[0]}`); next(); });

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const bad = (res, msg, code = 400) => res.status(code).json({ errors: [].concat(msg) });
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const cookies = (h) => Object.fromEntries(String(h || '').split(';').map((c) => c.trim().split('=')).filter((a) => a[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));

// simple in-memory rate limiter (per key)
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now(), arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(key, arr); return arr.length > max;
}
// Route-level limiter: `max` requests per `windowMs` for each key (default: per IP). Replies 429 + Retry-After.
const RATE_SCALE = Number(process.env.RATE_LIMIT_SCALE) || 1; // tests raise this; production keeps 1
const limit = (name, max, windowMs, keyFn = (req) => req.ip, msg = 'Too many requests. Please slow down and try again shortly.') => (req, res, next) => {
  const key = name + ':' + keyFn(req), now = Date.now(), arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max * RATE_SCALE) { res.setHeader('Retry-After', Math.ceil((windowMs - (now - arr[0])) / 1000)); return bad(res, msg, 429); }
  arr.push(now); hits.set(key, arr); next();
};
const byUser = (req) => (req.user ? 'u' + req.user.id : req.ip);
app.use('/api', limit('api', 300, 60e3)); // overall cap for every API call
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some((t) => now - t < 3600e3)) hits.delete(k); }, 600e3).unref();

// ---------- passwords ----------
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16), key = await scrypt(pw, salt, 64);
  return salt.toString('hex') + ':' + key.toString('hex');
}
async function checkPassword(pw, stored) {
  const [s, k] = String(stored).split(':'); if (!s || !k) return false;
  const key = await scrypt(String(pw), Buffer.from(s, 'hex'), 64), want = Buffer.from(k, 'hex');
  return key.length === want.length && crypto.timingSafeEqual(key, want);
}
let DUMMY; // used so unknown emails take as long as wrong passwords
const passwordProblem = (pw) => {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password must be at least 8 characters';
  if (pw.length > 128) return 'Password is too long (max 128 characters)';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password must contain at least one letter and one number';
  return null;
};

// ---------- sessions ----------
const COOKIE = 'cc_session';
async function startSession(req, res, userId, remember) {
  const token = crypto.randomBytes(32).toString('hex'), secs = remember ? 30 * 86400 : 86400;
  await db.query('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))', [userId, sha(token), secs]);
  await db.query('UPDATE users SET last_login = NOW() WHERE id = ?', [userId]);
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${secs}${secure ? '; Secure' : ''}`);
}
const clearCookie = (res) => res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, emailVerified: !!u.email_verified, role: u.role || 'user', provider: u.auth_provider || '' });
const promoteAdmin = async (id, email) => { if (process.env.ADMIN_EMAIL && String(email).toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase()) await db.query("UPDATE users SET role = 'admin' WHERE id = ?", [id]); };

const attachUser = wrap(async (req, res, next) => {
  const t = cookies(req.headers.cookie)[COOKIE];
  if (t) {
    const [r] = await db.query('SELECT u.id, u.name, u.email, u.email_verified, u.role, u.auth_provider FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > NOW() AND u.is_active = 1', [sha(t)]);
    if (r.length) { req.user = r[0]; req.tokenHash = sha(t); }
  }
  next();
});
const requireAuth = (req, res, next) => (req.user ? next() : bad(res, 'Please log in', 401));
// Authorization: only accounts with the admin role pass. Every /api/admin route uses this on the server, not just in the UI.
const requireAdmin = (req, res, next) => (!req.user ? bad(res, 'Please log in', 401) : req.user.role === 'admin' ? next() : bad(res, 'Administrator access required', 403));
// State-changing requests must carry a custom header, which other websites cannot send (CSRF protection).
const csrf = (req, res, next) => (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('X-CareerCompass') === '1' ? next() : bad(res, 'Blocked request', 403));
const GUARDED = /^\/api\/(auth|cc|admin)(?=\/|$)/; // lookahead: Express must not consume the slash after the prefix
app.use(GUARDED, csrf);
app.use(GUARDED, attachUser);

// ---------- rate limits (brute-force and abuse protection) ----------
app.post('/api/auth/login', limit('login-ip', 30, 10 * 60e3, undefined, 'Too many login attempts from this device. Please wait a few minutes.'));
app.post('/api/auth/signup', limit('signup-ip', 10, 3600e3, undefined, 'Too many sign-ups from this device. Try again later.'));
app.post('/api/auth/password', limit('password', 5, 15 * 60e3, byUser, 'Too many password changes. Try again later.'));
app.put('/api/auth/profile', limit('profile', 20, 600e3, byUser));
app.delete('/api/auth/account', limit('delete-account', 3, 3600e3, byUser));

// ---------- auth ----------
const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
app.post('/api/auth/signup', wrap(async (req, res) => {
  const name = String(req.body.name || '').trim(), email = String(req.body.email || '').trim().toLowerCase(), pw = req.body.password;
  const errs = [];
  if (name.length < 2 || name.length > 60) errs.push('Name must be 2 to 60 characters');
  if (!EMAIL.test(email) || email.length > 254) errs.push('Enter a valid email address');
  const pp = passwordProblem(pw); if (pp) errs.push(pp);
  if (errs.length) return bad(res, errs);
  try {
    const uname = (name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20) || 'user') + '_' + crypto.randomBytes(2).toString('hex');
    const [r] = await db.query('INSERT INTO users (name, email, password_hash, username) VALUES (?, ?, ?, ?)', [name, email, await hashPassword(pw), uname]);
    await promoteAdmin(r.insertId, email);
    const devLink = await ctx.sendVerification({ id: r.insertId, name, email }).catch((e) => { console.error('verification mail: ' + e.message); });
    await startSession(req, res, r.insertId, true);
    const [[u]] = await db.query('SELECT * FROM users WHERE id = ?', [r.insertId]).then(([x]) => [x]);
    await ctx.audit(r.insertId, 'signup', email);
    res.status(201).json({ user: publicUser(u), devLink: !require('./lib/mailer').smtpConfigured() && process.env.NODE_ENV !== 'production' ? devLink : undefined });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return bad(res, 'An account with this email already exists. Try logging in.', 409);
    throw e;
  }
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase(), pw = String(req.body.password || '');
  if (limited('login:' + req.ip + ':' + email, 8, 10 * 60e3)) return bad(res, 'Too many attempts. Please wait a few minutes and try again.', 429);
  const [r] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const ok = await checkPassword(pw, r.length ? r[0].password_hash : DUMMY);
  if (!r.length || !ok) return bad(res, 'Incorrect email or password', 401);
  if (!r[0].is_active) return bad(res, 'This account has been disabled. Contact an administrator.', 403);
  await promoteAdmin(r[0].id, email);
  await startSession(req, res, r[0].id, !!req.body.remember);
  const [[u2]] = await db.query('SELECT * FROM users WHERE id = ?', [r[0].id]).then(([x]) => [x]);
  await ctx.audit(r[0].id, 'login', email);
  res.json({ user: publicUser(u2) });
}));

app.get('/api/auth/me', (req, res) => (req.user ? res.json({ user: publicUser(req.user) }) : bad(res, 'Not logged in', 401)));

app.post('/api/auth/logout', wrap(async (req, res) => {
  if (req.tokenHash) await db.query('DELETE FROM sessions WHERE token_hash = ?', [req.tokenHash]);
  clearCookie(res); res.json({ ok: true });
}));

app.post('/api/auth/password', requireAuth, wrap(async (req, res) => {
  const [r] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await checkPassword(req.body.current || '', r[0].password_hash))) return bad(res, 'Current password is incorrect', 401);
  const pp = passwordProblem(req.body.next); if (pp) return bad(res, pp);
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(req.body.next), req.user.id]);
  await db.query('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', [req.user.id, req.tokenHash]); // sign out other devices
  res.json({ ok: true });
}));

app.put('/api/auth/profile', requireAuth, wrap(async (req, res) => {
  const name = String(req.body.name || '').trim(), email = String(req.body.email || '').trim().toLowerCase(), errs = [];
  if (name.length < 2 || name.length > 60) errs.push('Name must be 2 to 60 characters');
  if (!EMAIL.test(email) || email.length > 254) errs.push('Enter a valid email address');
  if (errs.length) return bad(res, errs);
  try { await db.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.user.id]); }
  catch (e) { if (e.code === 'ER_DUP_ENTRY') return bad(res, 'That email is already used by another account', 409); throw e; }
  res.json({ user: { ...publicUser(req.user), name, email } });
}));

app.delete('/api/auth/account', requireAuth, wrap(async (req, res) => {
  const [r] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await checkPassword(req.body.password || '', r[0].password_hash))) return bad(res, 'Password is incorrect', 401);
  await db.query('DELETE FROM users WHERE id = ?', [req.user.id]);
  clearCookie(res); res.json({ ok: true });
}));

app.get('/api/health', wrap(async (req, res) => {
  const [[{ users }]] = await db.query('SELECT COUNT(*) AS users FROM users').then(([r]) => [r]);
  res.json({ ok: true, database: DBNAME, accounts: users });
}));

// ---------- feature modules (routes/authx.js always; routes/cc.js and routes/admin.js when present) ----------
const ready = [];
const ctx = {
  app, express, wrap, bad, limit, byUser, requireAuth, requireAdmin, sha, crypto, EMAIL, hashPassword, checkPassword, passwordProblem, startSession, publicUser, promoteAdmin, cookies, folio, ready,
  audit: async (userId, action, detail) => { try { await db.query('INSERT INTO activity_log (user_id, action, detail) VALUES (?, ?, ?)', [userId || null, action, String(detail || '').slice(0, 250)]); } catch (e) { /* log table optional */ } },
  get db() { return db; },
};
['authx', 'cc', 'admin'].forEach((m) => { const f = path.join(__dirname, 'routes', m + '.js'); if (fs.existsSync(f)) require(f)(ctx); });

// ---------- embedded Folio Studio (portfolio maker) + the built React app ----------
// Folio Studio endpoints are public, so they get their own limits (create, PIN guessing, messages, syncs).
app.post('/api/portfolios', limit('folio-create', 10, 3600e3, undefined, 'Too many portfolios created from this device. Try again later.'));
app.post('/api/p/:slug/login', limit('folio-pin', 10, 600e3, (req) => req.ip + ':' + req.params.slug, 'Too many PIN attempts. Please wait a few minutes.'));
app.post('/api/p/:slug/messages', limit('folio-msg', 20, 3600e3, (req) => req.ip + ':' + req.params.slug, 'Too many messages sent. Try again later.'));
app.post('/api/p/:slug/sync/:what', limit('folio-sync', 30, 600e3));
app.put('/api/p/:slug', limit('folio-edit', 60, 600e3));
app.delete('/api/p/:slug', limit('folio-delete', 10, 3600e3));
app.get('/api/github/:user', limit('github', 30, 600e3));
app.get('/api/linkedin/preview', limit('linkedin', 30, 600e3));
app.use(folio.router);
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(DIST, 'index.html')));
}
app.use((err, req, res, next) => {
  console.error('  ! ' + err.message);
  const msg = err.type === 'entity.too.large' ? 'Data is too large' : 'Something went wrong';
  res.status(err.type === 'entity.too.large' ? 400 : 500).json({ errors: [msg] });
});

(async () => {
  try {
    DUMMY = await hashPassword('not-a-real-password');
    const c = await mysql.createConnection({ ...CFG, multipleStatements: true });
    const files = fs.readdirSync(path.join(__dirname, 'db')).filter((f) => /^schema.*\.sql$/.test(f)).sort();
    for (const f of files) await c.query(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8').replace(/careercompass_db/g, DBNAME));
    await c.end();
    db = mysql.createPool({ ...CFG, database: DBNAME, waitForConnections: true, connectionLimit: 10 }); await db.query('SELECT 1');
    console.log(`\u2714 MySQL connected (${DBNAME})`);
    if (process.env.ADMIN_EMAIL) await db.query("UPDATE users SET role = 'admin' WHERE email = ?", [process.env.ADMIN_EMAIL.trim().toLowerCase()]);
    await folio.init();
    for (const fn of ready) await fn();
    await db.query('DELETE FROM sessions WHERE expires_at < NOW()');
    setInterval(() => db.query('DELETE FROM sessions WHERE expires_at < NOW()').catch(() => {}), 3600e3).unref();
    app.listen(PORT, () => console.log(`\u2714 CareerCompass running at http://localhost:${PORT}`));
  } catch (e) { console.error('\u2718 Could not start: ' + e.message + '\n  Check MySQL is running and DB_USER / DB_PASSWORD are correct.'); process.exit(1); }
})();
