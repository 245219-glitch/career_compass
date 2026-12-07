// Run with: npm test   (needs MySQL running). Starts its own server on port 5056 with a separate test database.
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
async function newUser() {
  const c = client(), email = `t${uniq()}@example.com`, r = await c.post('/api/auth/signup', { name: 'Test User', email, password: 'Strong123' });
  assert.equal(r.status, 201, JSON.stringify(r.json)); return { c, email, user: r.json.user };
}
async function admin() {
  const c = client(), r = await c.post('/api/auth/login', { email: 'coco@example.com', password: 'Coco@12345' });
  assert.equal(r.status, 200, JSON.stringify(r.json)); return c;
}

before(async () => {
  const db = await mysql.createConnection(dbConf);
  await db.query('DROP DATABASE IF EXISTS careercompass_test'); await db.end();
  server = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(PORT), DB_NAME: 'careercompass_test', RATE_LIMIT_SCALE: '50' } });
  await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('server did not start')), 25000); server.stdout.on('data', (d) => { if (String(d).includes('CareerCompass running')) { clearTimeout(t); resolve(); } }); server.stderr.on('data', (d) => { clearTimeout(t); reject(new Error(String(d))); }); });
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
  assert.equal((await client().post('/api/auth/login', { email, password: 'WrongPass1' })).status, 401);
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
  assert.ok((await (await admin()).get('/api/admin/mentor-requests')).json.requests.length >= 1);
});

test('admin has full control: create student, edit, reset password, view data, delete', async () => {
  const ad = await admin(), email = `n${uniq()}@example.org`;
  assert.equal((await ad.post('/api/admin/users', { name: 'N', email: 'bad', password: 'x' })).status, 400);
  const made = await ad.post('/api/admin/users', { name: 'New Student', email, password: 'Student123', role: 'user' });
  assert.equal(made.status, 201);
  assert.equal((await ad.post('/api/admin/users', { name: 'New Student', email, password: 'Student123' })).status, 409);
  assert.equal((await client().post('/api/auth/login', { email, password: 'Student123' })).status, 200);
  assert.equal((await ad.put('/api/admin/users/' + made.json.id, { password: 'Another456', name: 'Renamed' })).status, 200);
  assert.equal((await client().post('/api/auth/login', { email, password: 'Student123' })).status, 401);
  assert.equal((await client().post('/api/auth/login', { email, password: 'Another456' })).status, 200);
  assert.equal((await ad.get('/api/admin/users/' + made.json.id)).json.user.name, 'Renamed');
  assert.equal((await ad.del('/api/admin/users/' + made.json.id)).status, 200);
});

test('demo student exists with saved data and cannot reach admin routes', async () => {
  const c = client(), r = await c.post('/api/auth/login', { email: 'student@example.com', password: 'Student@12345' });
  assert.equal(r.status, 200); assert.equal(r.json.user.role, 'user');
  assert.ok((await c.get('/api/cc/state')).json.state.skills.includes('React'));
  assert.equal((await c.get('/api/admin/users')).status, 403);
});

test('GitHub and LinkedIn endpoints validate input', async () => {
  const { c } = await newUser();
  assert.equal((await c.get('/api/cc/github?user=' + encodeURIComponent('not a user!'))).status, 400);
  assert.equal((await c.post('/api/cc/linkedin/preview', { urls: [] })).status, 400);
  const r = await c.post('/api/cc/linkedin/preview', { urls: ['https://evil.example.com/in/x'] });
  assert.equal(r.json.items[0].ok, false); // only linkedin.com links are fetched
});
