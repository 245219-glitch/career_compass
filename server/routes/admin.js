// Administrator API (CCA edition). Every route requires the admin role on the server (requireAdmin).
module.exports = (c) => {
  const { app, wrap, bad, limit, byUser, requireAdmin } = c;
  const A = '/api/admin';
  app.use(A, requireAdmin, limit('admin', 200, 60e3, byUser));
  const id = (req) => { const n = Number(req.params.id); return Number.isInteger(n) && n > 0 ? n : 0; };
  const cleanSkills = (v) => [...new Set((Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim()).filter(Boolean))].slice(0, 20);
  const three = (v, d) => (Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(+x) && +x >= 0) ? v.map(Number) : d);
  const pct = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));

  // ----- dashboard -----
  app.get(A + '/stats', wrap(async (req, res) => {
    const q = async (sql) => (await c.db.query(sql))[0];
    const [[u]] = [await q("SELECT COUNT(*) AS total, SUM(role='admin') AS admins, SUM(is_active=0) AS disabled, SUM(created_at > NOW() - INTERVAL 7 DAY) AS week FROM users")];
    const [[k]] = [await q('SELECT COUNT(*) AS n FROM cc_careers')], [[qn]] = [await q('SELECT COUNT(*) AS n FROM cc_questions')];
    const [[m]] = [await q("SELECT COUNT(*) AS total, SUM(status='pending') AS pending FROM cc_mentor_requests")];
    const [[s]] = [await q('SELECT COUNT(*) AS n FROM cc_user_state')];
    let portfolios = 0; try { portfolios = (await c.folio.adminList()).length; } catch (e) { /* folio unavailable */ }
    const signups = await q("SELECT DATE(created_at) AS day, COUNT(*) AS n FROM users WHERE created_at > NOW() - INTERVAL 14 DAY GROUP BY DATE(created_at) ORDER BY day");
    const targets = [];
    const [rows] = await c.db.query('SELECT state FROM cc_user_state');
    const tally = {}; rows.forEach((r) => { try { const t = JSON.parse(r.state).target; if (t) tally[t] = (tally[t] || 0) + 1; } catch (e) { /* skip */ } });
    Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 5).forEach(([name, n]) => targets.push({ name, n }));
    res.json({ users: Number(u.total), admins: Number(u.admins || 0), disabled: Number(u.disabled || 0), newThisWeek: Number(u.week || 0), careers: k.n, questions: qn.n, mentorRequests: Number(m.total), pendingMentor: Number(m.pending || 0), withData: s.n, portfolios, signups, topTargets: targets });
  }));

  // ----- users -----
  app.get(A + '/users', wrap(async (req, res) => {
    const [r] = await c.db.query('SELECT id, name, email, role, is_active AS active, email_verified AS verified, auth_provider AS provider, last_login AS lastLogin, created_at AS createdAt FROM users ORDER BY id');
    res.json({ users: r });
  }));
  // One user with their saved CareerCompass data (read-only view for the administrator)
  app.get(A + '/users/:id', wrap(async (req, res) => {
    const uid = id(req); if (!uid) return bad(res, 'Invalid user');
    const [r] = await c.db.query('SELECT id, name, email, role, is_active AS active, email_verified AS verified, auth_provider AS provider, last_login AS lastLogin, created_at AS createdAt FROM users WHERE id = ?', [uid]);
    if (!r.length) return bad(res, 'User not found', 404);
    const [s] = await c.db.query('SELECT state, updated_at AS updatedAt FROM cc_user_state WHERE user_id = ?', [uid]);
    let state = null; try { state = s.length ? JSON.parse(s[0].state) : null; } catch (e) { /* unreadable */ }
    const [m] = await c.db.query('SELECT mentor, status FROM cc_mentor_requests WHERE user_id = ?', [uid]);
    res.json({ user: r[0], state, savedAt: s.length ? s[0].updatedAt : null, mentorRequests: m });
  }));
  // Create a student or another administrator (any valid email address)
  app.post(A + '/users', wrap(async (req, res) => {
    const name = String(req.body.name || '').trim(), email = String(req.body.email || '').trim().toLowerCase(), role = req.body.role === 'admin' ? 'admin' : 'user', errs = [];
    if (name.length < 2 || name.length > 60) errs.push('Name must be 2 to 60 characters');
    if (!c.EMAIL.test(email) || email.length > 254) errs.push('Enter a valid email address');
    const pp = c.passwordProblem(req.body.password); if (pp) errs.push(pp);
    if (errs.length) return bad(res, errs);
    try {
      const uname = (name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20) || 'user') + '_' + c.crypto.randomBytes(2).toString('hex');
      const [r] = await c.db.query('INSERT INTO users (name, email, password_hash, username, email_verified, role) VALUES (?, ?, ?, ?, 1, ?)', [name, email, await c.hashPassword(req.body.password), uname, role]);
      await c.audit(req.user.id, 'admin_user_create', `${email} (${role})`); res.status(201).json({ id: r.insertId });
    } catch (e) { if (e.code === 'ER_DUP_ENTRY') return bad(res, 'An account with this email already exists', 409); throw e; }
  }));
  // Edit name / email, reset a password, change role, enable or disable
  app.put(A + '/users/:id', wrap(async (req, res) => {
    const uid = id(req); if (!uid) return bad(res, 'Invalid user');
    const self = uid === req.user.id, { role, active, name, email, password } = req.body;
    if (self && (role !== undefined || active !== undefined)) return bad(res, 'You cannot change your own role or status');
    if (role !== undefined && !['user', 'admin'].includes(role)) return bad(res, 'Role must be user or admin');
    const errs = [];
    if (name !== undefined && (String(name).trim().length < 2 || String(name).trim().length > 60)) errs.push('Name must be 2 to 60 characters');
    if (email !== undefined && (!c.EMAIL.test(String(email).trim().toLowerCase()) || String(email).length > 254)) errs.push('Enter a valid email address');
    if (password !== undefined) { const pp = c.passwordProblem(password); if (pp) errs.push(pp); }
    if (errs.length) return bad(res, errs);
    try {
      if (name !== undefined) await c.db.query('UPDATE users SET name = ? WHERE id = ?', [String(name).trim(), uid]);
      if (email !== undefined) await c.db.query('UPDATE users SET email = ? WHERE id = ?', [String(email).trim().toLowerCase(), uid]);
    } catch (e) { if (e.code === 'ER_DUP_ENTRY') return bad(res, 'That email is already used by another account', 409); throw e; }
    if (password !== undefined) { await c.db.query('UPDATE users SET password_hash = ? WHERE id = ?', [await c.hashPassword(password), uid]); await c.db.query('DELETE FROM sessions WHERE user_id = ?', [uid]); }
    if (role !== undefined) await c.db.query('UPDATE users SET role = ? WHERE id = ?', [role, uid]);
    if (active !== undefined) {
      await c.db.query('UPDATE users SET is_active = ? WHERE id = ?', [active ? 1 : 0, uid]);
      if (!active) await c.db.query('DELETE FROM sessions WHERE user_id = ?', [uid]); // sign them out now
    }
    await c.audit(req.user.id, 'admin_user_update', `user ${uid}: ${Object.keys(req.body).filter((k) => k !== 'password').join(', ')}${password !== undefined ? ', password reset' : ''}`);
    res.json({ ok: true });
  }));
  // Clear a user's saved CareerCompass data (the account stays)
  app.delete(A + '/users/:id/data', wrap(async (req, res) => {
    const uid = id(req); if (!uid) return bad(res, 'Invalid user');
    await c.db.query('DELETE FROM cc_user_state WHERE user_id = ?', [uid]); await c.db.query('DELETE FROM cc_mentor_requests WHERE user_id = ?', [uid]);
    await c.audit(req.user.id, 'admin_user_data_clear', `user ${uid}`); res.json({ ok: true });
  }));
  app.delete(A + '/users/:id', wrap(async (req, res) => {
    const uid = id(req); if (!uid) return bad(res, 'Invalid user');
    if (uid === req.user.id) return bad(res, 'You cannot delete your own account here');
    await c.db.query('DELETE FROM users WHERE id = ?', [uid]);
    await c.audit(req.user.id, 'admin_user_delete', `user ${uid}`);
    res.json({ ok: true });
  }));

  // ----- careers -----
  const careerBody = (b) => {
    const name = String(b.name || '').trim(), skills = cleanSkills(b.skills), errs = [];
    if (name.length < 2 || name.length > 80) errs.push('Career name must be 2 to 80 characters');
    if (!skills.length) errs.push('Add at least one skill');
    return { errs, v: [name, String(b.icon || '⭐').slice(0, 8), JSON.stringify(skills), JSON.stringify(three(b.salary, [80, 180, 350])), JSON.stringify(three(b.usd, [45, 85, 130])), pct(b.demandPk ?? 50), pct(b.demandGlobal ?? 50)] };
  };
  app.post(A + '/careers', wrap(async (req, res) => {
    const { errs, v } = careerBody(req.body); if (errs.length) return bad(res, errs);
    try { const [r] = await c.db.query('INSERT INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES (?, ?, ?, ?, ?, ?, ?)', v); await c.audit(req.user.id, 'admin_career_add', v[0]); res.status(201).json({ id: r.insertId }); }
    catch (e) { if (e.code === 'ER_DUP_ENTRY') return bad(res, 'A career with that name already exists', 409); throw e; }
  }));
  app.put(A + '/careers/:id', wrap(async (req, res) => {
    const cid = id(req); if (!cid) return bad(res, 'Invalid career');
    const { errs, v } = careerBody(req.body); if (errs.length) return bad(res, errs);
    try { await c.db.query('UPDATE cc_careers SET name=?, icon=?, skills=?, salary_pkr=?, salary_usd=?, demand_pk=?, demand_global=? WHERE id=?', [...v, cid]); await c.audit(req.user.id, 'admin_career_edit', v[0]); res.json({ ok: true }); }
    catch (e) { if (e.code === 'ER_DUP_ENTRY') return bad(res, 'A career with that name already exists', 409); throw e; }
  }));
  app.delete(A + '/careers/:id', wrap(async (req, res) => {
    const cid = id(req); if (!cid) return bad(res, 'Invalid career');
    await c.db.query('DELETE FROM cc_careers WHERE id = ?', [cid]); await c.audit(req.user.id, 'admin_career_delete', `career ${cid}`); res.json({ ok: true });
  }));

  // ----- quiz questions -----
  app.get(A + '/questions', wrap(async (req, res) => {
    const [r] = await c.db.query('SELECT id, skill, question, options, answer FROM cc_questions ORDER BY skill, id');
    res.json({ questions: r.map((x) => ({ ...x, options: JSON.parse(x.options) })) });
  }));
  app.post(A + '/questions', wrap(async (req, res) => {
    const skill = String(req.body.skill || '').trim(), question = String(req.body.question || '').trim();
    const options = (Array.isArray(req.body.options) ? req.body.options : String(req.body.options || '').split(',')).map((s) => String(s).trim()).filter(Boolean), answer = Number(req.body.answer);
    const errs = [];
    if (!skill || skill.length > 60) errs.push('Skill is required (max 60 characters)');
    if (!question || question.length > 300) errs.push('Question is required (max 300 characters)');
    if (options.length < 2 || options.length > 6) errs.push('Give 2 to 6 options');
    if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) errs.push('The correct option number must match one of the options');
    if (errs.length) return bad(res, errs);
    const [r] = await c.db.query('INSERT INTO cc_questions (skill, question, options, answer) VALUES (?, ?, ?, ?)', [skill, question, JSON.stringify(options), answer]);
    await c.audit(req.user.id, 'admin_question_add', skill); res.status(201).json({ id: r.insertId });
  }));
  app.delete(A + '/questions/:id', wrap(async (req, res) => {
    const qid = id(req); if (!qid) return bad(res, 'Invalid question');
    await c.db.query('DELETE FROM cc_questions WHERE id = ?', [qid]); await c.audit(req.user.id, 'admin_question_delete', `question ${qid}`); res.json({ ok: true });
  }));

  // ----- mentorship requests -----
  app.get(A + '/mentor-requests', wrap(async (req, res) => {
    const [r] = await c.db.query('SELECT m.id, m.mentor, m.status, m.created_at AS createdAt, u.name AS userName, u.email FROM cc_mentor_requests m JOIN users u ON u.id = m.user_id ORDER BY m.id DESC LIMIT 200');
    res.json({ requests: r });
  }));
  app.put(A + '/mentor-requests/:id', wrap(async (req, res) => {
    const rid = id(req); if (!rid) return bad(res, 'Invalid request');
    if (!['pending', 'approved', 'declined'].includes(req.body.status)) return bad(res, 'Invalid status');
    await c.db.query('UPDATE cc_mentor_requests SET status = ? WHERE id = ?', [req.body.status, rid]);
    await c.audit(req.user.id, 'admin_mentor_status', `request ${rid} -> ${req.body.status}`); res.json({ ok: true });
  }));

  // ----- Folio Studio portfolios (the portfolio maker's own database) -----
  app.get(A + '/portfolios', wrap(async (req, res) => res.json({ portfolios: await c.folio.adminList() })));
  app.delete(A + '/portfolios/:slug', wrap(async (req, res) => {
    if (!/^[a-z0-9-]{1,80}$/.test(req.params.slug)) return bad(res, 'Invalid portfolio');
    const ok = await c.folio.adminDelete(req.params.slug); if (!ok) return bad(res, 'Portfolio not found', 404);
    await c.audit(req.user.id, 'admin_portfolio_delete', req.params.slug); res.json({ ok: true });
  }));

  // ----- audit log -----
  app.get(A + '/log', wrap(async (req, res) => {
    const [r] = await c.db.query('SELECT l.id, l.action, l.detail, l.created_at AS createdAt, u.name AS userName FROM activity_log l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.id DESC LIMIT 60');
    res.json({ log: r });
  }));
};
