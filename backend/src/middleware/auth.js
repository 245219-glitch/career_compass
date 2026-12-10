// Authentication (who are you?), authorization (what may you do?) and CSRF protection.
const { db } = require('../config/database');
const { sha, parseCookies, COOKIE } = require('../utils/session');
const { bad, wrap } = require('../utils/response');

// Reads the session cookie and puts the logged-in user on req.user.
const attachUser = wrap(async (req, res, next) => {
  const t = parseCookies(req.headers.cookie)[COOKIE];
  if (t) {
    const [r] = await db.query('SELECT u.id, u.name, u.email, u.email_verified, u.role, u.auth_provider FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > NOW() AND u.is_active = 1', [sha(t)]);
    if (r.length) { req.user = r[0]; req.tokenHash = sha(t); }
  }
  next();
});

const requireAuth = (req, res, next) => (req.user ? next() : bad(res, 'Please log in', 401));
// Only accounts with the admin role pass. Every /api/admin route uses this on the server, not just in the UI.
const requireAdmin = (req, res, next) => (!req.user ? bad(res, 'Please log in', 401) : req.user.role === 'admin' ? next() : bad(res, 'Administrator access required', 403));
// State-changing requests must carry a custom header, which other websites cannot send.
const csrf = (req, res, next) => (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('X-CareerCompass') === '1' ? next() : bad(res, 'Blocked request', 403));

module.exports = { attachUser, requireAuth, requireAdmin, csrf };
