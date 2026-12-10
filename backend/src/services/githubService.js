// GitHub integration: reads a user's profile and public repositories through the GitHub REST API (server side).
// GITHUB_TOKEN (optional, in backend/.env) raises GitHub's rate limit from 60 to 5000 requests per hour.
const ghCache = new Map();
const ghName = (input) => {
  const t = String(input || '').trim(), m = t.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})(?:[/?#].*)?$/i), u = m ? m[1] : t.replace(/^@/, '');
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(u) ? u : null;
};
const ghFail = (status, msg) => Object.assign(new Error(msg), { status });
async function ghGet(url) {
  let r;
  try { r = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'CareerCompass', Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {}) } }); }
  catch (e) { throw ghFail(502, 'The server cannot reach GitHub. Check the internet connection.'); }
  if (r.status === 404) throw ghFail(404, 'GitHub user not found.');
  if (r.status === 401) throw ghFail(502, 'GitHub rejected the token. Check GITHUB_TOKEN in server/.env (the token alone on the line, no spaces or comments).');
  if (r.status === 403 || r.status === 429) {
    const reset = Number(r.headers.get('x-ratelimit-reset')), when = reset ? ' It resets at ' + new Date(reset * 1000).toLocaleTimeString() + '.' : '';
    throw ghFail(429, 'GitHub rate limit reached.' + when + ' Add GITHUB_TOKEN to server/.env to raise the limit to 5000/hour.');
  }
  if (!r.ok) throw ghFail(502, 'GitHub request failed (HTTP ' + r.status + ').');
  return r.json();
}
async function ghProfile(u) {
  const hit = ghCache.get(u.toLowerCase()); if (hit && Date.now() - hit.t < 10 * 60e3) return hit.d;
  const g = await ghGet('https://api.github.com/users/' + u);
  let repos = [];
  for (let page = 1; page <= 5; page++) { // up to 500 repositories
    const batch = await ghGet(`https://api.github.com/users/${u}/repos?per_page=100&page=${page}&sort=pushed`);
    repos = repos.concat(batch); if (batch.length < 100) break;
  }
  repos = repos.map((r) => ({ name: r.name, description: r.description || '', language: r.language || '', topics: r.topics || [], stars: r.stargazers_count, forks: r.forks_count, url: r.html_url, homepage: r.homepage || '', pushedAt: r.pushed_at, createdAt: r.created_at, fork: !!r.fork, archived: !!r.archived, license: r.license ? r.license.spdx_id || r.license.name : '', size: r.size }));
  const languages = {}; repos.filter((r) => !r.fork && r.language).forEach((r) => { languages[r.language] = (languages[r.language] || 0) + 1; });
  const d = { user: { login: g.login, name: g.name || '', avatar: g.avatar_url, bio: g.bio || '', company: g.company || '', location: g.location || '', blog: g.blog || '', followers: g.followers, following: g.following, publicRepos: g.public_repos, url: g.html_url, createdAt: g.created_at }, repos, languages, stars: repos.reduce((a, r) => a + (r.fork ? 0 : r.stars), 0) };
  ghCache.set(u.toLowerCase(), { t: Date.now(), d }); return d;
}

module.exports = { ghName, ghProfile };
