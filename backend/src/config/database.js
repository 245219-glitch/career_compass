// Plain mysql2 pool (used for sessions and auth tokens) and the database bootstrap that runs the SQL schema files.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('./env');

// Order matters: schema.sql creates the database and users table, schema.cca.sql adds the CareerCompass tables.
const SCHEMA_FILES = ['schema.sql', 'schema.cca.sql'];
const cfg = { host: env.db.host, user: env.db.user, password: env.db.password };
let pool;

// Thin wrapper so other modules can `require` it before the pool exists and call db.query() later.
const db = { query: (...args) => pool.query(...args) };

async function initDatabase() {
  const conn = await mysql.createConnection({ ...cfg, multipleStatements: true });
  for (const file of SCHEMA_FILES) {
    const sql = fs.readFileSync(path.join(env.paths.schema, file), 'utf8').replace(/careercompass_db/g, env.db.name);
    await conn.query(sql);
  }
  await conn.end();
  pool = mysql.createPool({ ...cfg, database: env.db.name, waitForConnections: true, connectionLimit: 10 });
  await pool.query('SELECT 1');
}

module.exports = { db, initDatabase };
