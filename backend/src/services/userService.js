// User helpers shared by the auth and admin controllers.
const { db } = require('../config/database');

// The only user fields the browser ever receives (never password hashes or tokens).
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, emailVerified: !!u.email_verified, role: u.role || 'user', provider: u.auth_provider || '' });
const makeUsername = (name, crypto) => (String(name || 'user').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20) || 'user') + '_' + crypto.randomBytes(2).toString('hex');
const findUserById = async (id) => (await db.query('SELECT * FROM users WHERE id = ?', [id]))[0][0];
const findUserByEmail = async (email) => (await db.query('SELECT * FROM users WHERE email = ?', [email]))[0][0];

module.exports = { publicUser, makeUsername, findUserById, findUserByEmail };
