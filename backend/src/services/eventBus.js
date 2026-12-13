// Live updates with Server-Sent Events (SSE): browsers keep one open connection to GET /api/events and the server pushes
// a small "something changed" message the moment data changes. Messages contain only topic names, never data; the browser
// then reloads the data through the normal (authorised) API.
const clients = new Set();
const ADMIN_TOPICS = new Set(['users', 'careers', 'questions', 'log', 'portfolios', 'stats']); // students never receive these
const MAX_CLIENTS = 500;

function addClient(res, user) {
  if (clients.size >= MAX_CLIENTS) return null;
  const client = { res, isAdmin: user.role === 'admin' };
  clients.add(client);
  return () => clients.delete(client);
}

function publish(topics) {
  const list = [...new Set(topics)];
  for (const c of clients) {
    const allowed = list.filter((t) => c.isAdmin || !ADMIN_TOPICS.has(t));
    if (allowed.length) c.res.write(`event: change\ndata: ${JSON.stringify({ topics: allowed })}\n\n`);
  }
}

// A comment line every 25 s keeps proxies from closing idle connections.
setInterval(() => { for (const c of clients) c.res.write(': ping\n\n'); }, 25e3).unref();

module.exports = { addClient, publish };