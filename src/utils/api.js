// Small fetch wrapper for the CareerCompass server. Sends the anti-CSRF header and turns errors into readable messages.
export class ApiError extends Error {
  constructor(errors, status) { super(errors.join('\n')); this.errors = errors; this.status = status; }
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = { 'X-CareerCompass': '1' };
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try { res = await fetch(path, { method, headers, body: payload, credentials: 'same-origin' }); }
  catch (e) { throw new ApiError(['Cannot reach the CareerCompass server. Start it with "npm start" and make sure MySQL is running.'], 0); }
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (!res.ok) {
    const wait = res.status === 429 && res.headers.get('Retry-After') ? ` Try again in about ${Math.ceil(Number(res.headers.get('Retry-After')) / 60) || 1} min.` : '';
    throw new ApiError((data.errors || [`Request failed (HTTP ${res.status})`]).map((m, i) => (i === 0 && wait && !/min/.test(m) ? m + wait : m)), res.status);
  }
  return data;
}
