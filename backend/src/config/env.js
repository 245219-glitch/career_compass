// Loads backend/.env (never committed) and exposes typed settings. Require this file first in server.js.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const text = (v, d = '') => (v === undefined || v === null || String(v).trim() === '' ? d : String(v).trim());

module.exports = {
  nodeEnv: text(process.env.NODE_ENV, 'development'),
  isProduction: text(process.env.NODE_ENV) === 'production',
  port: Number(process.env.PORT) || 5000,
  baseUrl: text(process.env.BASE_URL, 'http://localhost:5000').replace(/\/+$/, ''),
  clientOrigins: text(process.env.CLIENT_ORIGIN).split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) || 1 : 0,
  rateScale: Number(process.env.RATE_LIMIT_SCALE) || 1, // tests raise this; production keeps 1
  db: {
    host: text(process.env.DB_HOST, 'localhost'),
    user: text(process.env.DB_USER, 'root'),
    password: process.env.DB_PASSWORD || '',
    name: text(process.env.DB_NAME, 'careercompass_db'),
  },
  groq: { apiKey: text(process.env.GROQ_API_KEY), model: text(process.env.GROQ_MODEL, 'openai/gpt-oss-120b'), baseUrl: text(process.env.GROQ_BASE_URL, 'https://api.groq.com/openai/v1').replace(/\/+$/, '') },
  admin: { email: text(process.env.ADMIN_EMAIL).toLowerCase(), password: process.env.ADMIN_PASSWORD || '', name: text(process.env.ADMIN_NAME, 'Administrator') },
  paths: {
    schema: path.join(__dirname, '..', '..', 'db'),
    dist: path.join(__dirname, '..', '..', '..', 'frontend', 'dist'),
  },
};