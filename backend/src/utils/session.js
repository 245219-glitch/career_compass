// Cookie sessions: the browser keeps a random token, the database keeps only its sha256 hash.
const crypto = require('crypto');
const { db } = require('../config/database');

const COOKIE = 'cc_session';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const parseCookies = (h) => Object.fromEntries(String(h || '').split(';').map((c) => c.trim().split('=')).filter((a) => a[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));

async function startSession(req, res, userId, remember) {
  const token = crypto.randomBytes(32).toString('hex'), secs = remember ? 30 * 86400 : 86400;
  await db.query('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))', [userId, sha(token), secs]);
  await db.query('UPDATE users SET last_login = NOW() WHERE id = ?', [userId]);
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${secs}${secure ? '; Secure' : ''}`);
}
const clearCookie = (res) => res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);

module.exports = { COOKIE, sha, parseCookies, startSession, clearCookie };
