// One-time links for email verification and password reset (only the hash of the token is stored).
const crypto = require('crypto');
const env = require('../config/env');
const { db } = require('../config/database');
const { sha } = require('../utils/session');
const mail = require('./mailerService');

async function makeToken(userId, type, minutes) {
  const tok = crypto.randomBytes(32).toString('base64url');
  await db.query('DELETE FROM auth_tokens WHERE user_id = ? AND type = ? AND used_at IS NULL', [userId, type]);
  await db.query('INSERT INTO auth_tokens (user_id, type, token_hash, expires_at) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))', [userId, type, sha(tok), minutes]);
  return tok;
}
async function useToken(raw, type) {
  const [r] = await db.query('SELECT id, user_id FROM auth_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND expires_at > NOW()', [sha(String(raw || '')), type]);
  if (!r.length) return null;
  await db.query('UPDATE auth_tokens SET used_at = NOW() WHERE id = ?', [r[0].id]);
  return r[0].user_id;
}
async function sendVerification(user) {
  const link = `${env.baseUrl}/api/auth/verify?token=${await makeToken(user.id, 'verify', 1440)}`;
  await mail.sendMail({ to: user.email, subject: 'Verify your CareerCompass email', text: `Hi ${user.name},\n\nConfirm your email address: ${link}\n\nThe link works for 24 hours.` });
  return link;
}
const devMode = () => !mail.smtpConfigured() && !env.isProduction; // in development the links are returned to the page / printed

module.exports = { makeToken, useToken, sendVerification, devMode };
