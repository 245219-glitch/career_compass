// First-start data: the career and quiz catalog, and the first administrator from backend/.env.
// There are NO built-in or demo accounts. Students sign up themselves; the administrator is created from ADMIN_EMAIL / ADMIN_PASSWORD.
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');
const { Career, Question, User } = require('../models');
const { hashPassword, passwordProblem } = require('../utils/password');
const { makeUsername } = require('./userService');

const seed = require(path.join(env.paths.schema, 'seed.json'));
const MENTORS = seed.mentors;

async function seedCatalog() {
  if (await Career.count()) return;
  await Career.bulkCreate(seed.careers.map((k) => ({ name: k.name, icon: k.icon, skills: JSON.stringify(k.skills), salaryPkr: JSON.stringify(k.salary), salaryUsd: JSON.stringify(k.usd), demandPk: k.demand.pk, demandGlobal: k.demand.global })));
  const rows = [];
  for (const [skill, qs] of Object.entries(seed.questions)) for (const [question, options, answer] of qs) rows.push({ skill, question, options: JSON.stringify(options), answer });
  await Question.bulkCreate(rows);
  console.log('\u2714 Catalog seeded (careers and quiz questions)');
}

// Creates the administrator named in .env, or promotes that email if the person already signed up.
async function ensureAdmin() {
  const { email, password, name } = env.admin;
  if (!email) { console.log('\u2139 No ADMIN_EMAIL in backend/.env: set ADMIN_EMAIL and ADMIN_PASSWORD to create the administrator for the Admin Portal.'); return; }
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    await existing.update({ role: 'admin', isActive: 1 });
    console.log(`\u2714 Administrator ready: ${email}`);
    return;
  }
  if (!password) { console.log(`\u2139 ADMIN_EMAIL is set but ADMIN_PASSWORD is empty and ${email} has no account yet. Set ADMIN_PASSWORD to create it.`); return; }
  const problem = passwordProblem(password);
  if (problem) { console.log('\u2718 ADMIN_PASSWORD not used: ' + problem); return; }
  await User.create({ name, email, passwordHash: await hashPassword(password), username: makeUsername(name, crypto), emailVerified: 1, role: 'admin' });
  console.log(`\u2714 Administrator created: ${email}`);
}

module.exports = { seedCatalog, ensureAdmin, MENTORS };
