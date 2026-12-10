// Student-facing API: career catalog, each student's saved data, mentorship requests, GitHub and LinkedIn.
const { Career, Question, MentorRequest, UserState } = require('../models');
const { bad } = require('../utils/response');
const { ghName, ghProfile } = require('../services/githubService');
const { linkedinPreview } = require('../services/linkedinService');
const { MENTORS } = require('../services/seedService');
const { audit } = require('../services/auditService');
const { serializeCareer } = require('../services/catalogService');

const parse = (t, d) => { try { return JSON.parse(t); } catch (e) { return d; } };

// The catalog shape matches the front-end data (careers.js) so no page had to change.
exports.catalog = async (req, res) => {
  const [cs, qs] = await Promise.all([Career.findAll({ order: [['id', 'ASC']] }), Question.findAll({ order: [['id', 'ASC']] })]);
  const questions = {};
  qs.forEach((r) => { (questions[r.skill] = questions[r.skill] || []).push([r.question, parse(r.options, []), r.answer]); });
  res.json({ careers: cs.map(serializeCareer), questions });
};

exports.getState = async (req, res) => {
  const row = await UserState.findByPk(req.user.id);
  if (!row) return bad(res, 'No saved data yet', 404);
  res.json({ state: parse(row.state, {}) });
};

exports.saveState = async (req, res) => {
  const s = req.body && req.body.state;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return bad(res, 'Invalid data');
  const text = JSON.stringify(s);
  if (text.length > 4e6) return bad(res, 'Data is too large');
  await UserState.upsert({ userId: req.user.id, state: text });
  res.json({ ok: true });
};

exports.myMentorRequests = async (req, res) => {
  const requests = await MentorRequest.findAll({ where: { userId: req.user.id }, attributes: ['mentor', 'status'], raw: true });
  res.json({ requests });
};

exports.requestMentor = async (req, res) => {
  const mentor = String(req.body.mentor || '').trim().slice(0, 80);
  if (!MENTORS.some((m) => m.name === mentor)) return bad(res, 'Unknown mentor');
  await MentorRequest.findOrCreate({ where: { userId: req.user.id, mentor } });
  await audit(req.user.id, 'mentor_request', mentor);
  res.status(201).json({ ok: true });
};

exports.github = async (req, res) => {
  const u = ghName(req.query.user); if (!u) return bad(res, 'Enter a GitHub username or a link like https://github.com/username');
  try { res.json(await ghProfile(u)); } catch (e) { if (e.status) return bad(res, e.message, e.status); throw e; }
};

exports.linkedinPreview = async (req, res) => {
  const urls = [...new Set((Array.isArray(req.body.urls) ? req.body.urls : []).map((x) => String(x).trim()).filter(Boolean))].slice(0, 15);
  if (!urls.length) return bad(res, 'Paste at least one LinkedIn link');
  const items = []; for (const u of urls) items.push(await linkedinPreview(u));
  res.json({ items, blocked: items.filter((i) => i.ok && !i.fetched).length });
};
