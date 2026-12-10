// The only place that knows how to talk to the backend. Components call functions from services/ instead of using fetch directly.
// VITE_API_BASE_URL (frontend/.env) is empty in development (the Vite proxy forwards /api to the server)
// and in production (Express serves the built app), so requests are same-origin and cookies just work.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

// Small fetch wrapper for the CareerCompass server. Sends the anti-CSRF header and turns errors into readable messages.
export class ApiError extends Error {
  constructor(errors, status) { super(errors.join('\n')); this.errors = errors; this.status = status; }
}

export async function api(path, { method = 'GET', body, form, query } = {}) {
  const headers = { 'X-CareerCompass': '1' };
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const qs = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])) : '';
  let res;
  try { res = await fetch(API_BASE_URL + path + qs, { method, headers, body: payload, credentials: API_BASE_URL ? 'include' : 'same-origin' }); }
  catch (e) { throw new ApiError(['Cannot reach the CareerCompass server. Start it with "npm start" in the backend folder and make sure MySQL is running.'], 0); }
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (!res.ok) {
    const wait = res.status === 429 && res.headers.get('Retry-After') ? ` Try again in about ${Math.ceil(Number(res.headers.get('Retry-After')) / 60) || 1} min.` : '';
    throw new ApiError((data.errors || [`Request failed (HTTP ${res.status})`]).map((m, i) => (i === 0 && wait && !/min/.test(m) ? m + wait : m)), res.status);
  }
  return data;
}
