// Security headers and CORS.
const cors = require('cors');
const env = require('../config/env');

const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
};

// CORS is only needed when the React app is served from another origin than the API (list them in CLIENT_ORIGIN).
// With the Vite proxy (development) or the built app served by Express (production) everything is one origin.
const corsMiddleware = env.clientOrigins.length ? cors({ origin: env.clientOrigins, credentials: true }) : (req, res, next) => next();

const requestLogger = (req, res, next) => { console.log(`${new Date().toLocaleTimeString()}  ${req.method.padEnd(6)} ${req.url.split('?')[0]}`); next(); };

module.exports = { securityHeaders, corsMiddleware, requestLogger };
