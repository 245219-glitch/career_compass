// Request validation for the administrator API.
const { passwordProblem } = require('../utils/password');
const { nameProblem, emailProblem, cleanName, cleanEmail } = require('./authValidators');

const toId = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : 0; };
const cleanSkills = (v) => [...new Set((Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim()).filter(Boolean))].slice(0, 20);
const three = (v, d) => (Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(+x) && +x >= 0) ? v.map(Number) : d);
const pct = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));

function validateNewUser(body) {
  const name = cleanName(body.name), email = cleanEmail(body.email), role = body.role === 'admin' ? 'admin' : 'user';
  return { errors: [nameProblem(name), emailProblem(email), passwordProblem(body.password)].filter(Boolean), name, email, role };
}

function validateUserUpdate(body, isSelf) {
  const { role, active, name, email, password } = body, errors = [];
  if (isSelf && (role !== undefined || active !== undefined)) return { errors: ['You cannot change your own role or status'] };
  if (role !== undefined && !['user', 'admin'].includes(role)) errors.push('Role must be user or admin');
  if (name !== undefined && nameProblem(cleanName(name))) errors.push('Name must be 2 to 60 characters');
  if (email !== undefined && emailProblem(cleanEmail(email))) errors.push('Enter a valid email address');
  if (password !== undefined) { const pp = passwordProblem(password); if (pp) errors.push(pp); }
  return { errors };
}

function validateCareer(b) {
  const name = String(b.name || '').trim(), skills = cleanSkills(b.skills), errors = [];
  if (name.length < 2 || name.length > 80) errors.push('Career name must be 2 to 80 characters');
  if (!skills.length) errors.push('Add at least one skill');
  return { errors, values: { name, icon: String(b.icon || '⭐').slice(0, 8), skills: JSON.stringify(skills), salaryPkr: JSON.stringify(three(b.salary, [80, 180, 350])), salaryUsd: JSON.stringify(three(b.usd, [45, 85, 130])), demandPk: pct(b.demandPk ?? 50), demandGlobal: pct(b.demandGlobal ?? 50) } };
}

function validateQuestion(b) {
  const skill = String(b.skill || '').trim(), question = String(b.question || '').trim(), errors = [];
  const options = (Array.isArray(b.options) ? b.options : String(b.options || '').split(',')).map((s) => String(s).trim()).filter(Boolean), answer = Number(b.answer);
  if (!skill || skill.length > 60) errors.push('Skill is required (max 60 characters)');
  if (!question || question.length > 300) errors.push('Question is required (max 300 characters)');
  if (options.length < 2 || options.length > 6) errors.push('Give 2 to 6 options');
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) errors.push('The correct option number must match one of the options');
  return { errors, values: { skill, question, options: JSON.stringify(options), answer } };
}

module.exports = { toId, validateNewUser, validateUserUpdate, validateCareer, validateQuestion };
