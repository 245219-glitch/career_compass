// Sign-up, log-in (separate Student and Admin portals), log-out, profile and password.
const crypto = require('crypto');
const { db } = require('../config/database');
const env = require('../config/env');
const { bad } = require('../utils/response');
const { hashPassword, checkPassword, getDummyHash, passwordProblem } = require('../utils/password');
const { startSession, clearCookie } = require('../utils/session');
const { limited } = require('../middleware/rateLimit');
const { PORTALS, validateSignup, validateProfile } = require('../validators/authValidators');
const { publicUser, makeUsername, findUserById } = require('../services/userService');
const { sendVerification, devMode } = require('../services/tokenService');
const { audit } = require('../services/auditService');

// Self sign-up always creates a STUDENT. Administrators are created from backend/.env or by another administrator.
exports.signup = async (req, res) => {
  const { errors, name, email } = validateSignup(req.body);
  if (errors.length) return bad(res, errors);
  try {
    const [r] = await db.query('INSERT INTO users (name, email, password_hash, username) VALUES (?, ?, ?, ?)', [name, email, await hashPassword(req.body.password), makeUsername(name, crypto)]);
    const devLink = await sendVerification({ id: r.insertId, name, email }).catch((e) => { console.error('verification mail: ' + e.message); });
    await startSession(req, res, r.insertId, true);
    await audit(r.insertId, 'signup', email);
    res.status(201).json({ user: publicUser(await findUserById(r.insertId)), devLink: devMode() ? devLink : undefined });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return bad(res, 'An account with this email already exists. Try logging in.', 409);
    throw e;
  }
};

// body: { email, password, remember, portal: 'student' | 'admin' }
// The portal decides who may enter: the Admin Portal only lets administrators in, the Student Portal only students.
exports.login = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase(), pw = String(req.body.password || ''), portal = req.body.portal;
  if (!PORTALS.includes(portal)) return bad(res, 'Choose the Student Portal or the Admin Portal to log in.', 400);
  if (limited('login:' + req.ip + ':' + email, 8, 10 * 60e3)) return bad(res, 'Too many attempts. Please wait a few minutes and try again.', 429);
  const [r] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const ok = await checkPassword(pw, r.length ? r[0].password_hash : await getDummyHash());
  if (!r.length || !ok) return bad(res, 'Incorrect email or password', 401);
  if (!r[0].is_active) return bad(res, 'This account has been disabled. Contact an administrator.', 403);
  const isAdmin = r[0].role === 'admin';
  if (portal === 'admin' && !isAdmin) return bad(res, 'This is not an administrator account. Please use the Student Portal.', 403);
  if (portal === 'student' && isAdmin) return bad(res, 'This is an administrator account. Please use the Admin Portal.', 403);
  await startSession(req, res, r[0].id, !!req.body.remember);
  await audit(r[0].id, 'login', `${email} (${portal} portal)`);
  res.json({ user: publicUser(await findUserById(r[0].id)) });
};

exports.me = (req, res) => (req.user ? res.json({ user: publicUser(req.user) }) : bad(res, 'Not logged in', 401));

exports.logout = async (req, res) => {
  if (req.tokenHash) await db.query('DELETE FROM sessions WHERE token_hash = ?', [req.tokenHash]);
  clearCookie(res); res.json({ ok: true });
};

exports.changePassword = async (req, res) => {
  const [r] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await checkPassword(req.body.current || '', r[0].password_hash))) return bad(res, 'Current password is incorrect', 401);
  const pp = passwordProblem(req.body.next); if (pp) return bad(res, pp);
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(req.body.next), req.user.id]);
  await db.query('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', [req.user.id, req.tokenHash]); // sign out other devices
  res.json({ ok: true });
};

exports.updateProfile = async (req, res) => {
  const { errors, name, email } = validateProfile(req.body);
  if (errors.length) return bad(res, errors);
  try { await db.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.user.id]); }
  catch (e) { if (e.code === 'ER_DUP_ENTRY') return bad(res, 'That email is already used by another account', 409); throw e; }
  res.json({ user: { ...publicUser(req.user), name, email } });
};

exports.deleteAccount = async (req, res) => {
  const [r] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await checkPassword(req.body.password || '', r[0].password_hash))) return bad(res, 'Password is incorrect', 401);
  await db.query('DELETE FROM users WHERE id = ?', [req.user.id]);
  clearCookie(res); res.json({ ok: true });
};

exports.health = async (req, res) => {
  const [[{ users }]] = await db.query('SELECT COUNT(*) AS users FROM users').then(([r]) => [r]);
  res.json({ ok: true, database: env.db.name, accounts: users });
};
