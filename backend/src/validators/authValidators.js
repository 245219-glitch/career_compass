// Request validation for accounts. Every function returns a list of error messages (empty = valid).
const { passwordProblem } = require('../utils/password');

const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const PORTALS = ['student', 'admin'];

const nameProblem = (name) => (name.length < 2 || name.length > 60 ? 'Name must be 2 to 60 characters' : null);
const emailProblem = (email) => (!EMAIL.test(email) || email.length > 254 ? 'Enter a valid email address' : null);

const cleanName = (v) => String(v || '').trim();
const cleanEmail = (v) => String(v || '').trim().toLowerCase();

function validateSignup(body) {
  const name = cleanName(body.name), email = cleanEmail(body.email);
  const errors = [nameProblem(name), emailProblem(email), passwordProblem(body.password)].filter(Boolean);
  return { errors, name, email };
}
function validateProfile(body) {
  const name = cleanName(body.name), email = cleanEmail(body.email);
  return { errors: [nameProblem(name), emailProblem(email)].filter(Boolean), name, email };
}

module.exports = { EMAIL, PORTALS, validateSignup, validateProfile, nameProblem, emailProblem, cleanName, cleanEmail };
