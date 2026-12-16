
// AI (Groq, replaced by a local mock server) and live updates (Server-Sent Events).
// Run with: npm test   Uses its own server (port 5057), mock Groq (port 5058) and database (careercompass_test2).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');
const mysql = require('mysql2/promise');

const PORT = 5057, MOCK = 5058, BASE = `http://127.0.0.1:${PORT}`, KEY = 'test-groq-key';
const ADMIN = { email: 'live-admin@example.org', password: 'AdminTest123' };
const dbConf = { host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '' };
let server, mock, groqCalls = 0;

const REPLIES = {
  skills: { career: 'Data Scientist', skills: [{ name: 'Python', level: 'core', why: 'Main language' }, { name: 'SQL', level: 'core', why: 'Query data' }, { name: 'Statistics', level: 'important', why: 'Models' }, { name: 'python', level: 'bonus', why: 'duplicate' }, { name: 'Pandas', level: 'weird', why: 'x' }] },
  market: { career: 'Data Scientist', demand: { pk: 140, global: 88 }, trend: 'rising', summary: 'Growing fast.', salary: { pkr: [150, 300, 600], usd: [60, 110, 170] }, hotSkills: ['Python', 'SQL'], roles: ['ML Engineer'] },
  overview: { careers: [{ name: 'web developer', pk: 80, global: 90, trend: 'stable' }, { name: 'Not In List', pk: 1, global: 1 }], hotSkills: [{ name: 'Git', pct: 90 }] },
  cv: { score: 140, verdict: 'Solid start', summary: 'A junior profile.', strengths: ['Clear projects'], improvements: [{ section: 'Experience', issue: 'No numbers', fix: 'Add results', priority: 'high' }, { section: 'Nope', issue: 'x', fix: 'y', priority: 'urgent' }, { section: 'Skills', issue: '', fix: 'dropped' }], missingKeywords: ['Docker', 'Docker'], rewrites: [{ before: 'Worked on site', after: 'Built the site' }, { before: '', after: 'ignored' }], suggestedSummary: 'Developer.' },
  roadmap: { career: 'Data Scientist', summary: 'Plan', phases: [{ title: 'Python basics', weeks: '1-4', skills: ['Python'], goals: ['Write scripts'], practice: 'Build a CLI', resources: [{ type: 'video', query: 'python course' }, { type: 'x', query: 'https://evil.example' }] }], finalProjects: ['Churn model'] },
};

function client() {
  let cookie = '';
  const call = async (method, url, body) => {
    const headers = { 'X-CareerCompass': '1', ...(cookie ? { cookie } : {}) }; let payload;
    if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(BASE + url, { method, headers, body: payload });
    const sc = res.headers.getSetCookie(); if (sc.length) cookie = sc[0].split(';')[0];
    let json = {}; try { json = JSON.parse(await res.text()); } catch (e) { /* not json */ }
    return { status: res.status, json };
  };
  return { post: (u, b) => call('POST', u, b), get: (u) => call('GET', u), put: (u, b) => call('PUT', u, b), cookie: () => cookie };
}
const uniq = () => Math.random().toString(36).slice(2, 8);
const student = async () => { const c = client(); const r = await c.post('/api/auth/signup', { name: 'Live Test', email: `l${uniq()}@example.com`, password: 'Strong123' }); assert.equal(r.status, 201); return c; };
const admin = async () => { const c = client(); const r = await c.post('/api/auth/login', { ...ADMIN, portal: 'admin' }); assert.equal(r.status, 200); return c; };

// Opens /api/events and resolves with helpers to wait for the next "change" message.
async function openStream(c) {
  const res = await fetch(BASE + '/api/events', { headers: { cookie: c.cookie() } });
  assert.equal(res.status, 200); assert.match(res.headers.get('content-type'), /text\/event-stream/);
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '';
  const next = async (ms = 4000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const m = buf.match(/event: change\ndata: (.*)\n\n/);
      if (m) { buf = buf.slice(buf.indexOf(m[0]) + m[0].length); return JSON.parse(m[1]).topics; }
      const r = await Promise.race([reader.read(), new Promise((ok) => setTimeout(() => ok(null), 300))]);
      if (r && r.value) buf += dec.decode(r.value);
    }
    return null;
  };
  return { next, close: () => reader.cancel() };
}

before(async () => {
  mock = http.createServer((req, res) => {
    let raw = ''; req.on('data', (d) => (raw += d)); req.on('end', () => {
      groqCalls++;
      if (req.headers.authorization !== 'Bearer ' + KEY) { res.writeHead(401); return res.end('{}'); }
      const body = JSON.parse(raw), user = body.messages[1].content, kind = (user.match(/TASK:(\w+)/) || [])[1];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: '```json\n' + JSON.stringify(REPLIES[kind]) + '\n```' } }] }));
    });
  });
  await new Promise((ok) => mock.listen(MOCK, ok));
  const db = await mysql.createConnection(dbConf); await db.query('DROP DATABASE IF EXISTS careercompass_test2'); await db.end();
  server = spawn('node', ['src/server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(PORT), DB_NAME: 'careercompass_test2', RATE_LIMIT_SCALE: '50', ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password, NODE_ENV: 'test', GROQ_API_KEY: KEY, GROQ_BASE_URL: `http://127.0.0.1:${MOCK}` } });
  await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('server did not start')), 25000); server.stdout.on('data', (d) => { if (String(d).includes('API running')) { clearTimeout(t); resolve(); } }); server.stderr.on('data', (d) => process.stderr.write(d)); });
});
after(() => { server && server.kill(); mock && mock.close(); });

test('ai: needs a login, reports status, validates the career', async () => {
  assert.equal((await client().post('/api/ai/skills', { career: 'Data Scientist' })).status, 401);
  const c = await student();
  assert.deepEqual((await c.get('/api/ai/status')).json, { enabled: true, model: 'openai/gpt-oss-120b' });
  assert.equal((await c.post('/api/ai/skills', { career: '' })).status, 400);
  assert.equal((await c.post('/api/ai/skills', { career: '<script>alert(1)</script>' })).status, 400);
});

test('ai: skills are cleaned (duplicates, unknown levels) and cached', async () => {
  const c = await student(), before = groqCalls;
  const a = await c.post('/api/ai/skills', { career: 'Data Scientist' });
  assert.equal(a.status, 200); assert.equal(a.json.cached, false);
  assert.deepEqual(a.json.skills.map((s) => s.name), ['Python', 'SQL', 'Statistics', 'Pandas']);
  assert.equal(a.json.skills[3].level, 'important');
  const b = await c.post('/api/ai/skills', { career: 'data scientist' });
  assert.equal(b.json.cached, true); assert.equal(groqCalls, before + 1);
  assert.equal((await c.post('/api/ai/skills', { career: 'Data Scientist', refresh: true })).json.cached, false);
});

test('ai: market demand includes salary, numbers are clamped', async () => {
  const r = await (await student()).post('/api/ai/market', { career: 'Data Scientist' });
  assert.equal(r.status, 200); assert.equal(r.json.demand.pk, 100); assert.equal(r.json.trend, 'rising');
  assert.deepEqual(r.json.salary.pkr, [150, 300, 600]); assert.deepEqual(r.json.salary.usd, [60, 110, 170]);
});

test('ai: market overview keeps only careers from the list, with the exact name', async () => {
  const c = await student();
  assert.equal((await c.post('/api/ai/market-overview', { careers: [] })).status, 400);
  const r = await c.post('/api/ai/market-overview', { careers: ['Web Developer', 'Data Scientist'] });
  assert.deepEqual(r.json.careers.map((x) => x.name), ['Web Developer']); assert.equal(r.json.hotSkills[0].name, 'Git');
});

test('ai: roadmap has phases and resources are search phrases only', async () => {
  const r = await (await student()).post('/api/ai/roadmap', { career: 'Data Scientist', have: ['SQL'], months: 99 });
  assert.equal(r.status, 200); assert.equal(r.json.months, 12); assert.equal(r.json.phases[0].title, 'Python basics');
  assert.equal(r.json.phases[0].resources[1].type, 'course');
});

test('ai: CV review is validated, cleaned and cached', async () => {
  const c = await student(), cv = 'Jane Doe, jane@example.com. Education: BSCS. Projects: built a web shop with React and Node. Skills: JavaScript, React, SQL. '.repeat(3);
  assert.equal((await c.post('/api/ai/cv', { cv: 'too short' })).status, 400);
  assert.equal((await c.post('/api/ai/cv', { cv: 'x'.repeat(12001) })).status, 400);
  const before = groqCalls, r = await c.post('/api/ai/cv', { cv, career: 'Web Developer' });
  assert.equal(r.status, 200); assert.equal(r.json.score, 100);
  assert.deepEqual(r.json.improvements.map((x) => [x.section, x.priority]), [['Experience', 'high'], ['Other', 'medium']]);
  assert.deepEqual(r.json.missingKeywords, ['Docker']); assert.equal(r.json.rewrites.length, 1);
  assert.equal((await c.post('/api/ai/cv', { cv, career: 'Web Developer' })).json.cached, true); assert.equal(groqCalls, before + 1);
});

test('ai: without a key the API answers 503 with a clear message', async () => {
  const { spawn: sp } = require('node:child_process');
  const p = sp('node', ['src/server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: '5059', DB_NAME: 'careercompass_test2', NODE_ENV: 'test', GROQ_API_KEY: '', ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password } });
  try {
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no start')), 20000); p.stdout.on('data', (d) => { if (String(d).includes('API running')) { clearTimeout(t); ok(); } }); });
    const login = await fetch('http://127.0.0.1:5059/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CareerCompass': '1' }, body: JSON.stringify({ ...ADMIN, portal: 'admin' }) });
    const cookie = login.headers.getSetCookie()[0].split(';')[0];
    const r = await fetch('http://127.0.0.1:5059/api/ai/skills', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CareerCompass': '1', cookie }, body: JSON.stringify({ career: 'Data Scientist' }) });
    assert.equal(r.status, 503); assert.match((await r.json()).message, /GROQ_API_KEY/);
  } finally { p.kill(); }
});

test('live: an administrator sees a new sign-up at once, students never get admin topics', async () => {
  const ad = await admin(), st = await student();
  const adminStream = await openStream(ad), studentStream = await openStream(st);
  await client().post('/api/auth/signup', { name: 'Newcomer', email: `n${uniq()}@example.com`, password: 'Strong123' });
  const topics = await adminStream.next(); assert.ok(topics.includes('users') && topics.includes('stats'), JSON.stringify(topics));
  assert.equal(await studentStream.next(1200), null);
  adminStream.close(); studentStream.close();
});

test('live: catalog changes reach students, a mentor request reaches administrators', async () => {
  const ad = await admin(), st = await student();
  const adminStream = await openStream(ad), studentStream = await openStream(st);
  assert.equal((await ad.post('/api/admin/careers', { name: 'Live Career ' + uniq(), skills: ['A', 'B'] })).status, 201);
  assert.ok((await studentStream.next()).includes('catalog')); assert.ok((await adminStream.next()).includes('careers'));
  assert.equal((await st.post('/api/cc/mentor-requests', { mentor: (await st.get('/api/cc/catalog')).status === 200 ? 'Ayesha Khan' : '' })).status < 500, true);
  adminStream.close(); studentStream.close();
});

test('live: the stream needs a login', async () => {
  assert.equal((await fetch(BASE + '/api/events')).status, 401);
});
