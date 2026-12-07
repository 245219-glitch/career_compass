// CareerCompass application API (CCA edition): catalog from SQL, each user's saved data, mentorship requests.
// Also seeds the catalog on first start, creates the demo accounts, and proxies GitHub (all repositories) and LinkedIn link previews.
const path = require('path');
module.exports = (c) => {
  const { app, wrap, bad, limit, byUser, requireAuth } = c;
  const seed = require(path.join(__dirname, '..', 'db', 'seed.json'));
  const parse = (t, d) => { try { return JSON.parse(t); } catch (e) { return d; } };

  // Demo accounts for testing (not created when NODE_ENV=production). Change or delete them before real use.
  //   Administrator: Coco   coco@example.com     Coco@12345     (separate admin console, full control)
  //   Student:       Demo   student@example.com  Student@12345   (normal user with sample data)
  const DEMO_STATE = { skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'], target: 'Frontend Developer', quiz: { JavaScript: 1, React: 0.67 }, github: null, history: [], maker: null,
    projects: [{ name: 'Portfolio Website', desc: 'Responsive personal site built with React, deployed with Docker and documented in a README with screenshots.', score: 57 }, { name: 'Task Tracker', desc: 'Task app with login (JWT auth), tests with Jest and a REST API.', score: 71 }] };
  async function seedDemoAccounts() {
    await c.db.query("INSERT IGNORE INTO users (name, email, password_hash, username, email_verified, role) VALUES ('Coco', 'coco@example.com', ?, 'coco', 1, 'admin')", [await c.hashPassword('Coco@12345')]);
    await c.db.query("UPDATE users SET role = 'admin', is_active = 1 WHERE email = 'coco@example.com'");
    const [r] = await c.db.query("INSERT IGNORE INTO users (name, email, password_hash, username, email_verified, role) VALUES ('Demo Student', 'student@example.com', ?, 'demo_student', 1, 'user')", [await c.hashPassword('Student@12345')]);
    if (r.affectedRows) await c.db.query('INSERT IGNORE INTO cc_user_state (user_id, state) VALUES (?, ?)', [r.insertId, JSON.stringify(DEMO_STATE)]);
    console.log('\u2714 Demo accounts ready: coco@example.com / Coco@12345 (admin) and student@example.com / Student@12345 (student)');
  }

  c.ready.push(async () => {
    const [[{ n }]] = await c.db.query('SELECT COUNT(*) AS n FROM cc_careers').then(([r]) => [r]);
    if (!n) {
      for (const k of seed.careers) await c.db.query('INSERT INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES (?, ?, ?, ?, ?, ?, ?)', [k.name, k.icon, JSON.stringify(k.skills), JSON.stringify(k.salary), JSON.stringify(k.usd), k.demand.pk, k.demand.global]);
      for (const [skill, qs] of Object.entries(seed.questions)) for (const [q, opts, ans] of qs) await c.db.query('INSERT INTO cc_questions (skill, question, options, answer) VALUES (?, ?, ?, ?)', [skill, q, JSON.stringify(opts), ans]);
      console.log('\u2714 Catalog seeded (careers and quiz questions)');
    }
    if (process.env.NODE_ENV !== 'production') await seedDemoAccounts();
  });

  // The catalog shape matches the original front-end data (careers.js) so no page had to change.
  app.get('/api/cc/catalog', requireAuth, wrap(async (req, res) => {
    const [cs] = await c.db.query('SELECT * FROM cc_careers ORDER BY id'), [qs] = await c.db.query('SELECT * FROM cc_questions ORDER BY id');
    const careers = cs.map((r) => ({ id: r.id, name: r.name, icon: r.icon, skills: parse(r.skills, []), salary: parse(r.salary_pkr, [0, 0, 0]), usd: parse(r.salary_usd, [0, 0, 0]), demand: { pk: r.demand_pk, global: r.demand_global } }));
    const questions = {};
    qs.forEach((r) => { (questions[r.skill] = questions[r.skill] || []).push([r.question, parse(r.options, []), r.answer]); });
    res.json({ careers, questions });
  }));

  app.get('/api/cc/state', requireAuth, wrap(async (req, res) => {
    const [r] = await c.db.query('SELECT state FROM cc_user_state WHERE user_id = ?', [req.user.id]);
    if (!r.length) return bad(res, 'No saved data yet', 404);
    res.json({ state: parse(r[0].state, {}) });
  }));
  app.put('/api/cc/state', requireAuth, limit('cc-state', 120, 60e3, byUser), wrap(async (req, res) => {
    const s = req.body && req.body.state;
    if (!s || typeof s !== 'object' || Array.isArray(s)) return bad(res, 'Invalid data');
    const text = JSON.stringify(s);
    if (text.length > 4e6) return bad(res, 'Data is too large');
    await c.db.query('INSERT INTO cc_user_state (user_id, state) VALUES (?, ?) ON DUPLICATE KEY UPDATE state = VALUES(state)', [req.user.id, text]);
    res.json({ ok: true });
  }));

  app.get('/api/cc/mentor-requests', requireAuth, wrap(async (req, res) => {
    const [r] = await c.db.query('SELECT mentor, status FROM cc_mentor_requests WHERE user_id = ?', [req.user.id]);
    res.json({ requests: r });
  }));
  app.post('/api/cc/mentor-requests', requireAuth, limit('mentor-req', 20, 3600e3, byUser), wrap(async (req, res) => {
    const mentor = String(req.body.mentor || '').trim().slice(0, 80);
    if (!seed.mentors.some((m) => m.name === mentor)) return bad(res, 'Unknown mentor');
    await c.db.query('INSERT IGNORE INTO cc_mentor_requests (user_id, mentor) VALUES (?, ?)', [req.user.id, mentor]);
    await c.audit(req.user.id, 'mentor_request', mentor);
    res.status(201).json({ ok: true });
  }));

  // ===================== GitHub: all public repositories of a user (server side, optional GITHUB_TOKEN raises the limit) =====================
  const ghCache = new Map();
  const ghName = (input) => {
    const t = String(input || '').trim(), m = t.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})(?:[/?#].*)?$/i), u = m ? m[1] : t.replace(/^@/, '');
    return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(u) ? u : null;
  };
  const ghFail = (status, msg) => Object.assign(new Error(msg), { status });
  async function ghGet(url) {
    let r;
    try { r = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'CareerCompass', Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {}) } }); }
    catch (e) { throw ghFail(502, 'The server cannot reach GitHub. Check the internet connection.'); }
    if (r.status === 404) throw ghFail(404, 'GitHub user not found.');
    if (r.status === 401) throw ghFail(502, 'GitHub rejected the token. Check GITHUB_TOKEN in server/.env (the token alone on the line, no spaces or comments).');
    if (r.status === 403 || r.status === 429) {
      const reset = Number(r.headers.get('x-ratelimit-reset')), when = reset ? ' It resets at ' + new Date(reset * 1000).toLocaleTimeString() + '.' : '';
      throw ghFail(429, 'GitHub rate limit reached.' + when + ' Add GITHUB_TOKEN to server/.env to raise the limit to 5000/hour.');
    }
    if (!r.ok) throw ghFail(502, 'GitHub request failed (HTTP ' + r.status + ').');
    return r.json();
  }
  async function ghProfile(u) {
    const hit = ghCache.get(u.toLowerCase()); if (hit && Date.now() - hit.t < 10 * 60e3) return hit.d;
    const g = await ghGet('https://api.github.com/users/' + u);
    let repos = [];
    for (let page = 1; page <= 5; page++) { // up to 500 repositories
      const batch = await ghGet(`https://api.github.com/users/${u}/repos?per_page=100&page=${page}&sort=pushed`);
      repos = repos.concat(batch); if (batch.length < 100) break;
    }
    repos = repos.map((r) => ({ name: r.name, description: r.description || '', language: r.language || '', topics: r.topics || [], stars: r.stargazers_count, forks: r.forks_count, url: r.html_url, homepage: r.homepage || '', pushedAt: r.pushed_at, createdAt: r.created_at, fork: !!r.fork, archived: !!r.archived, license: r.license ? r.license.spdx_id || r.license.name : '', size: r.size }));
    const languages = {}; repos.filter((r) => !r.fork && r.language).forEach((r) => { languages[r.language] = (languages[r.language] || 0) + 1; });
    const d = { user: { login: g.login, name: g.name || '', avatar: g.avatar_url, bio: g.bio || '', company: g.company || '', location: g.location || '', blog: g.blog || '', followers: g.followers, following: g.following, publicRepos: g.public_repos, url: g.html_url, createdAt: g.created_at }, repos, languages, stars: repos.reduce((a, r) => a + (r.fork ? 0 : r.stars), 0) };
    ghCache.set(u.toLowerCase(), { t: Date.now(), d }); return d;
  }
  app.get('/api/cc/github', requireAuth, limit('cc-github', 30, 600e3, byUser), wrap(async (req, res) => {
    const u = ghName(req.query.user); if (!u) return bad(res, 'Enter a GitHub username or a link like https://github.com/username');
    try { res.json(await ghProfile(u)); } catch (e) { if (e.status) return bad(res, e.message, e.status); throw e; }
  }));

  // ===================== LinkedIn: link previews (profile and post links) =====================
  // LinkedIn has no public API for reading someone's profile or posts, and it blocks server requests for most pages.
  // So this reads what LinkedIn publishes for each link (Open Graph: title, text, image, video) and says clearly when it was blocked.
  const decode = (t) => String(t || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/\s+/g, ' ').trim();
  const og = (html, k) => { const m = html.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]*content=["\']([^"\']*)["\']', 'i')) || html.match(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + k + '["\']', 'i')); return m ? decode(m[1]) : ''; };
  const httpsUrl = (v) => { try { const u = new URL(decode(v)); return u.protocol === 'https:' ? u.href : ''; } catch (e) { return ''; } };
  const liUrl = (v) => { try { const u = new URL(String(v || '').trim()); return u.protocol === 'https:' && /(^|\.)linkedin\.com$/i.test(u.hostname) ? u : null; } catch (e) { return null; } };
  async function linkedinPreview(raw) {
    const u = liUrl(raw); if (!u) return { url: String(raw).slice(0, 200), ok: false, error: 'Only https://www.linkedin.com links are supported' };
    const kind = /^\/in\//i.test(u.pathname) ? 'profile' : /^\/(posts|feed\/update|pulse)\//i.test(u.pathname) ? 'post' : 'other';
    const out = { url: u.origin + u.pathname, kind, title: '', description: '', image: '', video: '', fetched: false };
    try {
      const r = await fetch(u.href, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CareerCompass/1.0; link preview)', Accept: 'text/html', 'Accept-Language': 'en' } });
      if (r.status === 200) {
        const html = (await r.text()).slice(0, 400000);
        out.title = og(html, 'og:title'); out.description = og(html, 'og:description') || og(html, 'description');
        out.image = httpsUrl(og(html, 'og:image')); out.video = httpsUrl(og(html, 'og:video:secure_url') || og(html, 'og:video:url') || og(html, 'og:video'));
        out.fetched = !!(out.title || out.description || out.image);
      }
    } catch (e) { /* blocked or offline: fall back to the link itself */ }
    if (!out.title) { // readable guesses from the link
      if (kind === 'profile') { const slug = (u.pathname.split('/')[2] || '').replace(/-[a-z0-9]{6,}$/i, ''); out.title = slug.split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || 'LinkedIn profile'; }
      else { const m = u.pathname.match(/\/posts\/([^_/]+)_([^/]+?)-(?:share|activity|ugcPost)-\d+/i); out.title = m ? decode(m[2].replace(/-/g, ' ')).replace(/^./, (x) => x.toUpperCase()) : 'LinkedIn post'; out.author = m ? m[1].replace(/-[a-z0-9]{6,}$/i, '').replace(/-/g, ' ') : ''; }
    }
    out.title = out.title.slice(0, 200); out.description = out.description.slice(0, 800); out.ok = true;
    return out;
  }
  app.post('/api/cc/linkedin/preview', requireAuth, limit('cc-linkedin', 20, 600e3, byUser), wrap(async (req, res) => {
    const urls = [...new Set((Array.isArray(req.body.urls) ? req.body.urls : []).map((x) => String(x).trim()).filter(Boolean))].slice(0, 15);
    if (!urls.length) return bad(res, 'Paste at least one LinkedIn link');
    const items = []; for (const u of urls) items.push(await linkedinPreview(u));
    res.json({ items, blocked: items.filter((i) => i.ok && !i.fetched).length });
  }));
};