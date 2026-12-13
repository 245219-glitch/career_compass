// GET /api/events: the live-update stream for the logged-in user (see services/eventBus.js).
const { addClient } = require('../services/eventBus');

exports.stream = (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  const remove = addClient(res, req.user);
  if (!remove) return res.end(); // too many open streams
  res.write('retry: 3000\n\nevent: ready\ndata: {}\n\n');
  req.on('close', remove);
};