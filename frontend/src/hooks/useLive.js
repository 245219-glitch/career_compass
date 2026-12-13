import { useEffect, useRef } from 'react';

// Live updates: one shared Server-Sent Events connection to GET /api/events. When the server says a topic changed
// (users, careers, catalog, mentor, log, ...) the components that listen to that topic reload their data at once.
const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const listeners = new Set();
let source = null, connectedBefore = false, retryTimer = null;

function connect() {
  if (source) return;
  source = new EventSource(BASE + '/api/events', { withCredentials: !!BASE });
  // After a lost connection comes back, reload everything once: events sent in the meantime were missed.
  source.addEventListener('ready', () => { if (connectedBefore) listeners.forEach((fn) => fn(['*'])); connectedBefore = true; });
  source.addEventListener('change', (e) => {
    try { const { topics } = JSON.parse(e.data); listeners.forEach((fn) => fn(topics)); } catch (err) { /* ignore a broken message */ }
  });
  source.onerror = () => { // the browser retries by itself unless the server refused (for example after logout)
    if (source && source.readyState === EventSource.CLOSED) { source = null; clearTimeout(retryTimer); retryTimer = setTimeout(() => listeners.size && connect(), 5000); }
  };
}
function disconnect() { if (source) source.close(); source = null; connectedBefore = false; clearTimeout(retryTimer); }

// useLiveTopic(['users', 'stats'], () => reload())  ->  calls reload() whenever one of those topics changes.
export function useLiveTopic(topics, onChange) {
  const callback = useRef(onChange);
  callback.current = onChange;
  const key = topics.join('|');
  useEffect(() => {
    const wanted = key.split('|');
    const listener = (changed) => { if (changed.includes('*') || changed.some((t) => wanted.includes(t))) callback.current(changed); };
    listeners.add(listener); connect();
    return () => { listeners.delete(listener); if (!listeners.size) disconnect(); };
  }, [key]);
}