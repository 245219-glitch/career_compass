// Small in-memory rate limiter (fine for one server). Replies 429 with Retry-After.
const env = require('../config/env');
const { bad } = require('../utils/response');

const hits = new Map();

// Manual check (used for per-email login attempts). Returns true when the limit is exceeded.
function limited(key, max, windowMs) {
  const now = Date.now(), arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(key, arr); return arr.length > max * env.rateScale;
}

// Route-level limiter: `max` requests per `windowMs` for each key (default: per IP).
const limit = (name, max, windowMs, keyFn = (req) => req.ip, msg = 'Too many requests. Please slow down and try again shortly.') => (req, res, next) => {
  const key = name + ':' + keyFn(req), now = Date.now(), arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max * env.rateScale) { res.setHeader('Retry-After', Math.ceil((windowMs - (now - arr[0])) / 1000)); return bad(res, msg, 429); }
  arr.push(now); hits.set(key, arr); next();
};
const byUser = (req) => (req.user ? 'u' + req.user.id : req.ip);

setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some((t) => now - t < 3600e3)) hits.delete(k); }, 600e3).unref();

module.exports = { limited, limit, byUser };
