// Password hashing with scrypt (built into Node). Only the salted hash is stored, never the password.
const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16), key = await scrypt(pw, salt, 64);
  return salt.toString('hex') + ':' + key.toString('hex');
}
async function checkPassword(pw, stored) {
  const [s, k] = String(stored).split(':'); if (!s || !k) return false;
  const key = await scrypt(String(pw), Buffer.from(s, 'hex'), 64), want = Buffer.from(k, 'hex');
  return key.length === want.length && crypto.timingSafeEqual(key, want);
}
// A real hash of a throwaway password: unknown emails then take as long to reject as wrong passwords (no user enumeration).
let dummy;
const getDummyHash = async () => (dummy = dummy || (await hashPassword('not-a-real-password')));

const passwordProblem = (pw) => {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password must be at least 8 characters';
  if (pw.length > 128) return 'Password is too long (max 128 characters)';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password must contain at least one letter and one number';
  return null;
};

module.exports = { hashPassword, checkPassword, getDummyHash, passwordProblem };
