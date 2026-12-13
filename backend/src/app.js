// Express application: middleware order, API routes, Folio Studio and the built React app. server.js starts it.
const fs = require('fs');
const path = require('path');
const express = require('express');
const env = require('./config/env');
const folio = require('./folio');
const { securityHeaders, corsMiddleware, requestLogger } = require('./middleware/security');
const { limit } = require('./middleware/rateLimit');
const liveEvents = require('./middleware/liveEvents');
const { apiNotFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
if (env.trustProxy) app.set('trust proxy', env.trustProxy); // behind a reverse proxy, so client IPs are real

app.use(securityHeaders);
app.use(corsMiddleware);
app.use(express.json({ limit: '5mb' }));
app.use(requestLogger);
app.use('/api', limit('api', 300, 60e3)); // overall cap for every API call

app.use('/api', liveEvents); // pushes live updates after every successful change
app.use('/api', require('./routes'));

// Folio Studio (portfolio maker) endpoints are public, so they get their own limits (create, PIN guessing, messages, syncs).
app.post('/api/portfolios', limit('folio-create', 10, 3600e3, undefined, 'Too many portfolios created from this device. Try again later.'));
app.post('/api/p/:slug/login', limit('folio-pin', 10, 600e3, (req) => req.ip + ':' + req.params.slug, 'Too many PIN attempts. Please wait a few minutes.'));
app.post('/api/p/:slug/messages', limit('folio-msg', 20, 3600e3, (req) => req.ip + ':' + req.params.slug, 'Too many messages sent. Try again later.'));
app.post('/api/p/:slug/sync/:what', limit('folio-sync', 30, 600e3));
app.put('/api/p/:slug', limit('folio-edit', 60, 600e3));
app.delete('/api/p/:slug', limit('folio-delete', 10, 3600e3));
app.use(folio.router);

// Production: serve the React app built by `npm run build` in frontend/ (frontend/dist).
if (fs.existsSync(env.paths.dist)) {
  app.use(express.static(env.paths.dist));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(env.paths.dist, 'index.html')));
}

app.use('/api', apiNotFound);
app.use(errorHandler);

module.exports = app;