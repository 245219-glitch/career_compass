// Administrator API. Every route is protected by requireAdmin (see routes/adminRoutes.js).
// List endpoints use server-side pagination and sorting through Sequelize:  ?page=1&limit=10&sortBy=name&order=asc&q=text
const { fn, col, Op } = require('sequelize');
const crypto = require('crypto');
const { sequelize, User, Career, Question, MentorRequest, UserState, ActivityLog, Session } = require('../models');
const folio = require('../folio');
const { bad } = require('../utils/response');
const { hashPassword } = require('../utils/password');
const { parsePagination, parseSort, searchWhere, pageResult } = require('../utils/pagination');
const { toId, validateNewUser, validateUserUpdate, validateCareer, validateQuestion } = require('../validators/adminValidators');
const { makeUsername } = require('../services/userService');
const { serializeCareer, parse } = require('../services/catalogService');
const { audit } = require('../services/auditService');

const USER_ATTRS = ['id', 'name', 'email', 'role', ['is_active', 'active'], ['email_verified', 'verified'], ['auth_provider', 'provider'], ['last_login', 'lastLogin'], ['created_at', 'createdAt']];
const asBool = (u) => ({ ...u, active: !!u.active, verified: !!u.verified });
const day = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

// ----- dashboard -----
exports.stats = async (req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 86400e3), twoWeeksAgo = new Date(Date.now() - 14 * 86400e3);
  const [users, admins, disabled, newThisWeek, careers, questions, mentorRequests, pendingMentor, withData, states] = await Promise.all([
    User.count(), User.count({ where: { role: 'admin' } }), User.count({ where: { isActive: 0 } }), User.count({ where: { createdAt: { [Op.gt]: weekAgo } } }),
    Career.count(), Question.count(), MentorRequest.count(), MentorRequest.count({ where: { status: 'pending' } }),
    UserState.count(), UserState.findAll({ attributes: ['state'], raw: true }),
  ]);
  let portfolios = 0; try { portfolios = (await folio.adminList()).length; } catch (e) { /* folio unavailable */ }
  const signups = (await User.findAll({ attributes: [[fn('DATE', col('created_at')), 'day'], [fn('COUNT', col('id')), 'n']], where: { createdAt: { [Op.gt]: twoWeeksAgo } }, group: [fn('DATE', col('created_at'))], order: [[fn('DATE', col('created_at')), 'ASC']], raw: true })).map((x) => ({ day: day(x.day), n: Number(x.n) }));
  const tally = {}; states.forEach((r) => { const t = parse(r.state, {}).target; if (t) tally[t] = (tally[t] || 0) + 1; });
  const topTargets = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, n]) => ({ name, n }));
  res.json({ users, admins, disabled, newThisWeek, careers, questions, mentorRequests, pendingMentor, withData, portfolios, signups, topTargets });
};

// ----- users -----
const USER_SORT = { id: ['id'], name: ['name'], email: ['email'], role: ['role'], active: ['isActive'], lastLogin: ['lastLogin'], createdAt: ['createdAt'] };
exports.listUsers = async (req, res) => {
  const pg = parsePagination(req.query), sort = parseSort(req.query, USER_SORT, 'id');
  const where = searchWhere(req.query.q, ['name', 'email']);
  const { count, rows } = await User.findAndCountAll({ attributes: USER_ATTRS, where, limit: pg.limit, offset: pg.offset, order: sort.clause, raw: true });
  res.json(pageResult(rows.map(asBool), count, pg, sort));
};

// One user with their saved data and mentorship requests (read-only view for the administrator), loaded through the model relationships.
exports.getUser = async (req, res) => {
  const uid = toId(req.params.id); if (!uid) return bad(res, 'Invalid user');
  const u = await User.findByPk(uid, { attributes: USER_ATTRS, include: [{ model: UserState, as: 'savedState', required: false }, { model: MentorRequest, as: 'mentorRequests', attributes: ['mentor', 'status'], required: false }] });
  if (!u) return bad(res, 'User not found', 404);
  const plain = u.get({ plain: true }), saved = plain.savedState;
  const { savedState, mentorRequests, ...user } = plain;
  res.json({ user: asBool(user), state: saved ? parse(saved.state, null) : null, savedAt: saved ? saved.updatedAt : null, mentorRequests });
};

exports.createUser = async (req, res) => {
  const { errors, name, email, role } = validateNewUser(req.body);
  if (errors.length) return bad(res, errors);
  if (await User.findOne({ where: { email } })) return bad(res, 'An account with this email already exists', 409);
  const u = await User.create({ name, email, passwordHash: await hashPassword(req.body.password), username: makeUsername(name, crypto), emailVerified: 1, role });
  await audit(req.user.id, 'admin_user_create', `${email} (${role})`);
  res.status(201).json({ id: u.id });
};

exports.updateUser = async (req, res) => {
  const uid = toId(req.params.id); if (!uid) return bad(res, 'Invalid user');
  const { errors } = validateUserUpdate(req.body, uid === req.user.id);
  if (errors.length) return bad(res, errors);
  const u = await User.findByPk(uid); if (!u) return bad(res, 'User not found', 404);
  const { role, active, name, email, password } = req.body, changes = {};
  if (name !== undefined) changes.name = String(name).trim();
  if (email !== undefined) changes.email = String(email).trim().toLowerCase();
  if (role !== undefined) changes.role = role;
  if (active !== undefined) changes.isActive = active ? 1 : 0;
  if (password !== undefined) changes.passwordHash = await hashPassword(password);
  try { await u.update(changes); }
  catch (e) { if (e.name === 'SequelizeUniqueConstraintError') return bad(res, 'That email is already used by another account', 409); throw e; }
  if (password !== undefined || active === false) await Session.destroy({ where: { userId: uid } }); // sign them out everywhere now
  await audit(req.user.id, 'admin_user_update', `user ${uid}: ${Object.keys(req.body).filter((k) => k !== 'password').join(', ')}${password !== undefined ? ', password reset' : ''}`);
  res.json({ ok: true });
};

exports.clearUserData = async (req, res) => {
  const uid = toId(req.params.id); if (!uid) return bad(res, 'Invalid user');
  await UserState.destroy({ where: { userId: uid } }); await MentorRequest.destroy({ where: { userId: uid } });
  await audit(req.user.id, 'admin_user_data_clear', `user ${uid}`); res.json({ ok: true });
};

exports.deleteUser = async (req, res) => {
  const uid = toId(req.params.id); if (!uid) return bad(res, 'Invalid user');
  if (uid === req.user.id) return bad(res, 'You cannot delete your own account here');
  await User.destroy({ where: { id: uid } });
  await audit(req.user.id, 'admin_user_delete', `user ${uid}`); res.json({ ok: true });
};

// ----- careers -----
const CAREER_SORT = { id: ['id'], name: ['name'], demandPk: ['demandPk'], demandGlobal: ['demandGlobal'], createdAt: ['createdAt'] };
exports.listCareers = async (req, res) => {
  const pg = parsePagination(req.query), sort = parseSort(req.query, CAREER_SORT, 'name');
  const { count, rows } = await Career.findAndCountAll({ where: searchWhere(req.query.q, ['name']), limit: pg.limit, offset: pg.offset, order: sort.clause });
  res.json(pageResult(rows.map(serializeCareer), count, pg, sort));
};
exports.createCareer = async (req, res) => {
  const { errors, values } = validateCareer(req.body); if (errors.length) return bad(res, errors);
  try { const c = await Career.create(values); await audit(req.user.id, 'admin_career_add', values.name); res.status(201).json({ id: c.id }); }
  catch (e) { if (e.name === 'SequelizeUniqueConstraintError') return bad(res, 'A career with that name already exists', 409); throw e; }
};
exports.updateCareer = async (req, res) => {
  const cid = toId(req.params.id); if (!cid) return bad(res, 'Invalid career');
  const { errors, values } = validateCareer(req.body); if (errors.length) return bad(res, errors);
  try { await Career.update(values, { where: { id: cid } }); await audit(req.user.id, 'admin_career_edit', values.name); res.json({ ok: true }); }
  catch (e) { if (e.name === 'SequelizeUniqueConstraintError') return bad(res, 'A career with that name already exists', 409); throw e; }
};
exports.deleteCareer = async (req, res) => {
  const cid = toId(req.params.id); if (!cid) return bad(res, 'Invalid career');
  await Career.destroy({ where: { id: cid } }); await audit(req.user.id, 'admin_career_delete', `career ${cid}`); res.json({ ok: true });
};

// ----- quiz questions -----
const QUESTION_SORT = { id: ['id'], skill: ['skill'], question: ['question'] };
exports.listQuestions = async (req, res) => {
  const pg = parsePagination(req.query), sort = parseSort(req.query, QUESTION_SORT, 'skill');
  const { count, rows } = await Question.findAndCountAll({ where: searchWhere(req.query.q, ['skill', 'question']), limit: pg.limit, offset: pg.offset, order: sort.clause, raw: true });
  res.json(pageResult(rows.map((x) => ({ ...x, options: parse(x.options, []) })), count, pg, sort));
};
exports.createQuestion = async (req, res) => {
  const { errors, values } = validateQuestion(req.body); if (errors.length) return bad(res, errors);
  const q = await Question.create(values); await audit(req.user.id, 'admin_question_add', values.skill); res.status(201).json({ id: q.id });
};
exports.deleteQuestion = async (req, res) => {
  const qid = toId(req.params.id); if (!qid) return bad(res, 'Invalid question');
  await Question.destroy({ where: { id: qid } }); await audit(req.user.id, 'admin_question_delete', `question ${qid}`); res.json({ ok: true });
};

// ----- mentorship requests (joined with the student through the MentorRequest -> User relationship) -----
const MENTOR_SORT = { id: ['id'], mentor: ['mentor'], status: ['status'], createdAt: ['createdAt'], userName: [{ model: User, as: 'user' }, 'name'] };
exports.listMentorRequests = async (req, res) => {
  const pg = parsePagination(req.query), sort = parseSort(req.query, MENTOR_SORT, 'id');
  const where = ['pending', 'approved', 'declined'].includes(req.query.status) ? { status: req.query.status } : undefined;
  const { count, rows } = await MentorRequest.findAndCountAll({ where, include: [{ model: User, as: 'user', attributes: ['name', 'email'], required: true }], limit: pg.limit, offset: pg.offset, order: sort.clause });
  res.json(pageResult(rows.map((m) => ({ id: m.id, mentor: m.mentor, status: m.status, createdAt: m.createdAt, userName: m.user.name, email: m.user.email })), count, pg, sort));
};
exports.updateMentorRequest = async (req, res) => {
  const rid = toId(req.params.id); if (!rid) return bad(res, 'Invalid request');
  if (!['pending', 'approved', 'declined'].includes(req.body.status)) return bad(res, 'Invalid status');
  await MentorRequest.update({ status: req.body.status }, { where: { id: rid } });
  await audit(req.user.id, 'admin_mentor_status', `request ${rid} -> ${req.body.status}`); res.json({ ok: true });
};

// ----- portfolios (the portfolio maker has its own database) -----
exports.listPortfolios = async (req, res) => res.json({ portfolios: await folio.adminList() });
exports.deletePortfolio = async (req, res) => {
  if (!/^[a-z0-9-]{1,80}$/.test(req.params.slug)) return bad(res, 'Invalid portfolio');
  if (!(await folio.adminDelete(req.params.slug))) return bad(res, 'Portfolio not found', 404);
  await audit(req.user.id, 'admin_portfolio_delete', req.params.slug); res.json({ ok: true });
};

// ----- activity log -----
const LOG_SORT = { id: ['id'], createdAt: ['createdAt'], action: ['action'], userName: [{ model: User, as: 'user' }, 'name'] };
exports.listLog = async (req, res) => {
  const pg = parsePagination(req.query), sort = parseSort(req.query, LOG_SORT, 'id');
  const order = req.query.sortBy ? sort.clause : [['id', 'DESC']]; // newest first unless the admin picks a column
  const { count, rows } = await ActivityLog.findAndCountAll({ include: [{ model: User, as: 'user', attributes: ['name'], required: false }], limit: pg.limit, offset: pg.offset, order });
  res.json(pageResult(rows.map((l) => ({ id: l.id, action: l.action, detail: l.detail, createdAt: l.createdAt, userName: l.user ? l.user.name : null })), count, pg, req.query.sortBy ? sort : { sortBy: 'id', order: 'DESC' }));
};
