// Run with: npm test   (from the backend folder; needs MySQL running). Starts its own server on port 5056 with a separate test database.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const mysql = require('mysql2/promise');

const PORT = 5056, BASE = `http://127.0.0.1:${PORT}`;
let server;
const dbConf = { host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '' };

function client() {
  let cookie = '';
  const call = async (method, url, body, extra = {}) => {
    const headers = { 'X-CareerCompass': '1', ...(cookie ? { cookie } : {}), ...extra };
    let payload; if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(BASE + url, { method, headers, body: payload, redirect: 'manual' });
    const sc = res.headers.getSetCookie(); if (sc.length) { const c = sc[0].split(';')[0]; cookie = c.endsWith('=') ? '' : c; }
    const text = await res.text(); let json = {}; try { json = JSON.parse(text); } catch (e) { /* not json */ }
    return { status: res.status, json };
  };
  return { get: (u) => call('GET', u), post: (u, b) => call('POST', u, b), put: (u, b) => call('PUT', u, b), del: (u) => call('DELETE', u) };
}
const uniq = () => Math.random().toString(36).slice(2, 8);
// The test administrator is created from the environment of the test server (no built-in accounts exist).
const TEST_ADMIN = { email: 'test-admin@example.org', password: 'AdminTest123' };
async function newUser() {
  const c = client(), email = `t${uniq()}@example.com`, r = await c.post('/api/auth/signup', { name: 'Test User', email, password: 'Strong123' });
  assert.equal(r.status, 201, JSON.stringify(r.json)); return { c, email, user: r.json.user };
}
async function admin() {
  const c = client(), r = await c.post('/api/auth/login', { email: TEST_ADMIN.email, password: TEST_ADMIN.password, portal: 'admin' });
  assert.equal(r.status, 200, JSON.stringify(r.json)); return c;
}

before(async () => {
  const db = await mysql.createConnection(dbConf);
  await db.query('DROP DATABASE IF EXISTS careercompass_test'); await db.end();
  server = spawn('node', ['src/server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(PORT), DB_NAME: 'careercompass_test', RATE_LIMIT_SCALE: '50', ADMIN_EMAIL: TEST_ADMIN.email, ADMIN_PASSWORD: TEST_ADMIN.password, NODE_ENV: 'test' } });
  await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('server did not start')), 25000); server.stdout.on('data', (d) => { if (String(d).includes('API running')) { clearTimeout(t); resolve(); } }); server.stderr.on('data', (d) => { clearTimeout(t); reject(new Error(String(d))); }); });
});
after(async () => { server && server.kill(); });

test('security: custom header required, weak password rejected, duplicate email blocked', async () => {
  assert.equal((await fetch(BASE + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
  assert.equal((await client().post('/api/auth/signup', { name: 'A', email: 'bad', password: 'abc' })).status, 400);
  const { email } = await newUser();
  assert.equal((await client().post('/api/auth/signup', { name: 'Again', email, password: 'Strong123' })).status, 409);
});

test('auth: login, session, logout', async () => {
  const { c, email } = await newUser();
  assert.equal((await c.get('/api/auth/me')).json.user.email, email);
  assert.equal((await client().post('/api/auth/login', { email, password: 'WrongPass1', portal: 'student' })).status, 401);
  assert.equal((await c.post('/api/auth/logout', {})).status, 200);
  assert.equal((await c.get('/api/auth/me')).status, 401);
});

test('user data is saved per account and not shared', async () => {
  const a = await newUser(), b = await newUser();
  assert.equal((await a.c.get('/api/cc/state')).status, 404);
  assert.equal((await a.c.put('/api/cc/state', { state: { skills: ['React'], target: 'Frontend Developer' } })).status, 200);
  assert.deepEqual((await a.c.get('/api/cc/state')).json.state.skills, ['React']);
  assert.equal((await b.c.get('/api/cc/state')).status, 404);
});

test('catalog is seeded from SQL', async () => {
  const { c } = await newUser(), r = await c.get('/api/cc/catalog');
  assert.ok(r.json.careers.length >= 10); assert.ok(r.json.questions.JavaScript.length >= 3);
});

test('authorization: normal users cannot use admin routes, admins can', async () => {
  const { c } = await newUser();
  assert.equal((await c.get('/api/admin/stats')).status, 403);
  assert.equal((await c.post('/api/admin/careers', { name: 'Hacker', skills: ['x'] })).status, 403);
  assert.equal((await client().get('/api/admin/users')).status, 401);
  const ad = await admin();
  assert.equal((await ad.get('/api/admin/stats')).status, 200);
});

test('admin: careers and questions CRUD, validation, user disable', async () => {
  const ad = await admin(), name = 'Test Career ' + uniq();
  assert.equal((await ad.post('/api/admin/careers', { name: 'X', skills: [] })).status, 400);
  const add = await ad.post('/api/admin/careers', { name, skills: 'A, B', salary: [1, 2, 3], usd: [1, 2, 3] });
  assert.equal(add.status, 201);
  assert.equal((await ad.post('/api/admin/careers', { name, skills: 'A' })).status, 409);
  const { c, user } = await newUser();
  assert.ok((await c.get('/api/cc/catalog')).json.careers.some((x) => x.name === name));
  assert.equal((await ad.del('/api/admin/careers/' + add.json.id)).status, 200);
  assert.equal((await ad.post('/api/admin/questions', { skill: 'Git', question: 'Q?', options: ['a', 'b'], answer: 5 })).status, 400);
  assert.equal((await ad.post('/api/admin/questions', { skill: 'Git', question: 'Q?', options: ['a', 'b'], answer: 1 })).status, 201);
  assert.equal((await ad.put('/api/admin/users/' + user.id, { active: false })).status, 200);
  assert.equal((await c.get('/api/auth/me')).status, 401); // disabled users are signed out
});

test('mentorship request is saved once and visible to admin', async () => {
  const { c } = await newUser();
  assert.equal((await c.post('/api/cc/mentor-requests', { mentor: 'Nobody' })).status, 400);
  assert.equal((await c.post('/api/cc/mentor-requests', { mentor: 'Ayesha Khan' })).status, 201);
  assert.equal((await c.get('/api/cc/mentor-requests')).json.requests.length, 1);
  assert.ok((await (await admin()).get('/api/admin/mentor-requests')).json.data.length >= 1);
});

test('admin has full control: create student, edit, reset password, view data, delete', async () => {
  const ad = await admin(), email = `n${uniq()}@example.org`;
  assert.equal((await ad.post('/api/admin/users', { name: 'N', email: 'bad', password: 'x' })).status, 400);
  const made = await ad.post('/api/admin/users', { name: 'New Student', email, password: 'Student123', role: 'user' });
  assert.equal(made.status, 201);
  assert.equal((await ad.post('/api/admin/users', { name: 'New Student', email, password: 'Student123' })).status, 409);
  assert.equal((await client().post('/api/auth/login', { email, password: 'Student123', portal: 'student' })).status, 200);
  assert.equal((await ad.put('/api/admin/users/' + made.json.id, { password: 'Another456', name: 'Renamed' })).status, 200);
  assert.equal((await client().post('/api/auth/login', { email, password: 'Student123', portal: 'student' })).status, 401);
  assert.equal((await client().post('/api/auth/login', { email, password: 'Another456', portal: 'student' })).status, 200);
  assert.equal((await ad.get('/api/admin/users/' + made.json.id)).json.user.name, 'Renamed');
  assert.equal((await ad.del('/api/admin/users/' + made.json.id)).status, 200);
});

test('GitHub and LinkedIn endpoints validate input', async () => {
  const { c } = await newUser();
  assert.equal((await c.get('/api/cc/github?user=' + encodeURIComponent('not a user!'))).status, 400);
  assert.equal((await c.post('/api/cc/linkedin/preview', { urls: [] })).status, 400);
  const r = await c.post('/api/cc/linkedin/preview', { urls: ['https://evil.example.com/in/x'] });
  assert.equal(r.json.items[0].ok, false); // only linkedin.com links are fetched
});

test('portals: students use the Student Portal, administrators the Admin Portal', async () => {
  const { email } = await newUser();
  assert.equal((await client().post('/api/auth/login', { email, password: 'Strong123' })).status, 400); // portal is required
  assert.equal((await client().post('/api/auth/login', { email, password: 'Strong123', portal: 'student' })).status, 200);
  const toAdmin = await client().post('/api/auth/login', { email, password: 'Strong123', portal: 'admin' });
  assert.equal(toAdmin.status, 403); assert.match(toAdmin.json.message, /Student Portal/);
  const toStudent = await client().post('/api/auth/login', { email: TEST_ADMIN.email, password: TEST_ADMIN.password, portal: 'student' });
  assert.equal(toStudent.status, 403); assert.match(toStudent.json.message, /Admin Portal/);
  assert.equal((await client().post('/api/auth/login', { email: TEST_ADMIN.email, password: 'WrongPass1', portal: 'admin' })).status, 401);
  const ok = await client().post('/api/auth/login', { email: TEST_ADMIN.email, password: TEST_ADMIN.password, portal: 'admin' });
  assert.equal(ok.status, 200); assert.equal(ok.json.user.role, 'admin');
});

test('there are no demo accounts', async () => {
  for (const [email, password] of [['coco@example.com', 'Coco@12345'], ['student@example.com', 'Student@12345']]) {
    for (const portal of ['student', 'admin']) assert.equal((await client().post('/api/auth/login', { email, password, portal })).status, 401);
  }
});

test('sign-up always creates a student, never an administrator', async () => {
  const c = client(), r = await c.post('/api/auth/signup', { name: 'Sneaky', email: `s${uniq()}@example.com`, password: 'Strong123', role: 'admin' });
  assert.equal(r.status, 201); assert.equal(r.json.user.role, 'user');
});

test('pagination: server returns one page, totals and respects limits', async () => {
  const ad = await admin();
  for (let i = 0; i < 12; i++) await newUser();
  const p1 = await ad.get('/api/admin/users?page=1&limit=5&sortBy=id&order=asc');
  assert.equal(p1.status, 200); assert.equal(p1.json.data.length, 5);
  assert.equal(p1.json.pagination.page, 1); assert.equal(p1.json.pagination.limit, 5);
  assert.ok(p1.json.pagination.totalRecords >= 13);
  assert.equal(p1.json.pagination.totalPages, Math.ceil(p1.json.pagination.totalRecords / 5));
  const p2 = await ad.get('/api/admin/users?page=2&limit=5&sortBy=id&order=asc');
  const ids1 = p1.json.data.map((u) => u.id), ids2 = p2.json.data.map((u) => u.id);
  assert.equal(ids2.length, 5); assert.ok(ids1.every((id) => !ids2.includes(id)), 'pages must not overlap');
  assert.ok(Math.min(...ids2) > Math.max(...ids1));
  assert.equal((await ad.get('/api/admin/users?limit=9999')).json.pagination.limit, 100); // capped
  assert.equal((await ad.get('/api/admin/users?page=-3&limit=abc')).json.pagination.page, 1); // bad input falls back
  assert.equal((await ad.get('/api/admin/users?page=9999&limit=5')).json.data.length, 0); // past the end: empty page
});

test('sorting: ascending and descending work together with pagination; unknown columns are ignored', async () => {
  const ad = await admin();
  const asc = (await ad.get('/api/admin/users?limit=100&sortBy=email&order=asc')).json.data.map((u) => u.email);
  const desc = (await ad.get('/api/admin/users?limit=100&sortBy=email&order=desc')).json.data.map((u) => u.email);
  assert.deepEqual(asc, [...asc].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
  assert.deepEqual(desc, [...asc].reverse());
  // sorted pages are slices of the same sorted list
  const a1 = (await ad.get('/api/admin/users?page=1&limit=4&sortBy=email&order=desc')).json.data.map((u) => u.email);
  const a2 = (await ad.get('/api/admin/users?page=2&limit=4&sortBy=email&order=desc')).json.data.map((u) => u.email);
  assert.deepEqual([...a1, ...a2], desc.slice(0, 8));
  const evil = await ad.get('/api/admin/users?sortBy=' + encodeURIComponent('password_hash; DROP TABLE users'));
  assert.equal(evil.status, 200); assert.equal(evil.json.sort.sortBy, 'id');
  const byName = await ad.get('/api/admin/careers?limit=100&sortBy=name&order=asc');
  const names = byName.json.data.map((c) => c.name); assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  assert.ok((await ad.get('/api/admin/mentor-requests?sortBy=userName&order=asc')).status === 200);
  assert.ok((await ad.get('/api/admin/log?sortBy=createdAt&order=desc')).json.data.length > 0);
  assert.ok((await ad.get('/api/admin/questions?sortBy=skill&order=desc&q=react')).json.data.every((q) => /react/i.test(q.skill + q.question)));
});

test('search: only matching users come back and the total reflects the search', async () => {
  const ad = await admin(), tag = 'zq' + uniq();
  for (let i = 0; i < 3; i++) await ad.post('/api/admin/users', { name: `Findme ${tag} ${i}`, email: `${tag}${i}@example.org`, password: 'Student123' });
  const r = await ad.get(`/api/admin/users?q=${tag}&limit=2&page=1`);
  assert.equal(r.json.pagination.totalRecords, 3); assert.equal(r.json.data.length, 2); assert.equal(r.json.pagination.totalPages, 2);
  assert.equal((await ad.get('/api/admin/users?q=%25')).json.pagination.totalRecords, 0); // "%" is searched literally
});

test('unknown API routes return a JSON 404', async () => {
  const r = await client().get('/api/nope'); assert.equal(r.status, 404); assert.ok(r.json.message);
});
