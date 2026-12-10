import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ALL_SKILLS } from '../data/careers';
import { Page, Card, Chip, Bar } from '../components/ui';
import { extractSkills, rankCareers } from '../utils/scoring';
import { api } from '../services/api';
import { RULES } from './Projects';

// GitHub is read by the CareerCompass server (all public repositories, optional GITHUB_TOKEN raises the rate limit).
const fetchGithub = (user) => api('/api/cc/github?user=' + encodeURIComponent(user.trim()));
const ago = (d) => { const days = Math.floor((Date.now() - new Date(d)) / 864e5); return days < 1 ? 'today' : days < 31 ? `${days}d ago` : days < 365 ? `${Math.floor(days / 30)}mo ago` : `${Math.floor(days / 365)}y ago`; };
const repoScore = (r) => { const blob = `${r.name} ${r.description} ${r.language} ${r.topics.join(' ')} ${r.homepage ? 'deploy' : ''} ${r.license ? 'docs' : ''}`; return Math.round((RULES.filter(([, re]) => re.test(blob)).length / RULES.length) * 100); };

// Minimal CSV reader (quotes, commas and line breaks inside quotes) for the files in LinkedIn's "Get a copy of your data" export.
function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((c) => c.trim())) rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some((c) => c.trim())) rows.push(row);
  const hi = rows.findIndex((r) => r.length > 1); if (hi < 0) return [];
  const head = rows[hi].map((h) => h.trim());
  return rows.slice(hi + 1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
const isImage = (u) => /\.(png|jpe?g|gif|webp)(\?|$)/i.test(u) || /media\.licdn\.com/i.test(u);
const isVideo = (u) => /\.(mp4|webm|mov)(\?|$)/i.test(u);

function Media({ image, video, link }) {
  return (
    <>
      {video && isVideo(video) ? <video className="post-media" controls preload="metadata" src={video} /> : null}
      {!(video && isVideo(video)) && image ? <img className="post-media" src={image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : null}
      {video && !isVideo(video) ? <a href={video} target="_blank" rel="noreferrer">Open video</a> : null}
      {!image && !video && link && isImage(link) ? <img className="post-media" src={link} alt="" loading="lazy" referrerPolicy="no-referrer" /> : null}
    </>
  );
}

export function ProfileAnalysis() {
  const { skills, careers, projects, set } = useApp();
  const [user, setUser] = useState('');
  const [text, setText] = useState('');
  const [li, setLi] = useState({ profile: '', posts: '' });
  const [liRes, setLiRes] = useState(null), [liBusy, setLiBusy] = useState(false), [liErr, setLiErr] = useState('');
  const [exp, setExp] = useState(null);
  const [gh, setGh] = useState(null), [q, setQ] = useState(''), [lang, setLang] = useState(''), [sort, setSort] = useState('pushed'), [showForks, setShowForks] = useState(false), [picked, setPicked] = useState([]);
  const [found, setFound] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState('');

  const loadGithub = async () => {
    setErr(''); setBusy(true); setNote('');
    try { const d = await fetchGithub(user); setGh(d); setPicked([]); setUser(d.user.login); set({ github: { user: d.user.login, repos: d.repos.length } }); }
    catch (e) { setErr(e.message); setGh(null); }
    setBusy(false);
  };
  const analyze = async () => {
    setErr('');
    let repos = gh ? gh.repos : [];
    if (user.trim() && !gh) { setBusy(true); try { const d = await fetchGithub(user); setGh(d); repos = d.repos; set({ github: { user: d.user.login, repos: d.repos.length } }); } catch (e) { setErr(e.message); } setBusy(false); }
    const repoText = repos.map((r) => `${r.language} ${r.topics.join(' ')} ${r.description}`).join(' ');
    const expText = exp ? [exp.profile.headline, exp.profile.summary, ...exp.skills, ...exp.positions.map((p) => `${p.title} ${p.desc}`), ...exp.posts.map((p) => p.text)].join(' ') : '';
    const liText = liRes ? liRes.items.map((i) => `${i.title} ${i.description}`).join(' ') : '';
    setFound(extractSkills(`${repoText} ${text} ${expText} ${liText}`, ALL_SKILLS));
  };
  const addAll = () => set({ skills: [...new Set([...skills, ...found])] });

  const repos = useMemo(() => {
    if (!gh) return [];
    const k = q.toLowerCase();
    return gh.repos.filter((r) => (showForks || !r.fork) && (!lang || r.language === lang) && (!k || `${r.name} ${r.description} ${r.topics.join(' ')}`.toLowerCase().includes(k)))
      .sort((a, b) => (sort === 'stars' ? b.stars - a.stars : sort === 'name' ? a.name.localeCompare(b.name) : new Date(b.pushedAt) - new Date(a.pushedAt)));
  }, [gh, q, lang, sort, showForks]);
  const toggleRepo = (n) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  const importRepos = (list) => {
    const have = new Set(projects.map((p) => p.name)), add = list.filter((r) => !have.has(r.name)).map((r) => ({ name: r.name, desc: r.description || `${r.language || 'Code'} repository on GitHub`, score: repoScore(r), url: r.url, lang: r.language, homepage: r.homepage }));
    set({ projects: [...projects, ...add] }); setNote(`${add.length} repositor${add.length === 1 ? 'y' : 'ies'} added to your projects (${list.length - add.length} already there). They now appear in Portfolio Maker and Resume Maker.`); setPicked([]);
  };

  const fetchLinkedin = async () => {
    setLiErr(''); setLiBusy(true); setLiRes(null);
    const urls = [li.profile, ...li.posts.split(/\s+/)].map((x) => x.trim()).filter(Boolean);
    try { setLiRes(await api('/api/cc/linkedin/preview', { method: 'POST', body: { urls } })); } catch (e) { setLiErr(e.message); }
    setLiBusy(false);
  };
  const readExport = async (files) => {
    const out = { profile: {}, positions: [], education: [], skills: [], certs: [], posts: [] };
    for (const f of files) {
      const name = f.name.toLowerCase(), rows = parseCsv(await f.text());
      if (name.startsWith('profile')) out.profile = rows[0] ? { name: `${rows[0]['First Name'] || ''} ${rows[0]['Last Name'] || ''}`.trim(), headline: rows[0].Headline || '', summary: rows[0].Summary || '', location: rows[0]['Geo Location'] || '', industry: rows[0].Industry || '' } : {};
      else if (name.startsWith('positions')) out.positions = rows.map((r) => ({ title: r.Title, company: r['Company Name'], desc: r.Description, from: r['Started On'], to: r['Finished On'], location: r.Location }));
      else if (name.startsWith('education')) out.education = rows.map((r) => ({ school: r['School Name'], degree: r['Degree Name'], from: r['Start Date'], to: r['End Date'], notes: r.Notes }));
      else if (name.startsWith('skills')) out.skills = rows.map((r) => r.Name).filter(Boolean);
      else if (name.startsWith('certifications')) out.certs = rows.map((r) => ({ name: r.Name, authority: r.Authority, url: r.Url, from: r['Started On'] }));
      else if (name.startsWith('shares') || name.startsWith('posts')) out.posts = rows.map((r) => ({ date: r.Date, link: r.ShareLink, text: r.ShareCommentary, shared: r.SharedUrl, media: r.MediaUrl })).filter((p) => p.text || p.link || p.media);
    }
    setExp(out);
  };

  return (
    <Page title="GitHub & LinkedIn Analysis" hint="Paste a GitHub link to load every public repository. Add LinkedIn links, or your LinkedIn data export, to see your profile and posts.">
      <Card title="GitHub profile link or username">
        <div className="row"><input value={user} onChange={(e) => setUser(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadGithub()} placeholder="https://github.com/username  or  username" /><button className="btn" onClick={loadGithub} disabled={busy || !user.trim()}>{busy ? 'Loading...' : 'Load all repositories'}</button></div>
        {err && <p className="error">{err}</p>}
      </Card>

      {gh && (
        <>
          <Card>
            <div className="gh-head">
              <img src={gh.user.avatar} alt="" className="gh-avatar" />
              <div>
                <h3 style={{ margin: 0 }}>{gh.user.name || gh.user.login} <span className="muted">@{gh.user.login}</span></h3>
                {gh.user.bio && <p>{gh.user.bio}</p>}
                <p className="muted">{[gh.user.company, gh.user.location, gh.user.blog].filter(Boolean).join(' · ')}</p>
                <div className="chips"><Chip>{gh.user.publicRepos} public repos</Chip><Chip>{gh.stars} stars earned</Chip><Chip>{gh.user.followers} followers</Chip><Chip>{gh.user.following} following</Chip><Chip>joined {new Date(gh.user.createdAt).getFullYear()}</Chip></div>
                <p><a href={gh.user.url} target="_blank" rel="noreferrer">Open on GitHub</a></p>
              </div>
            </div>
            {Object.keys(gh.languages).length > 0 && <div className="chips">{Object.entries(gh.languages).sort((a, b) => b[1] - a[1]).map(([l, n]) => <Chip key={l} active={lang === l} onClick={() => setLang(lang === l ? '' : l)}>{l} · {n}</Chip>)}</div>}
          </Card>
          <Card title={`Repositories (${repos.length} shown of ${gh.repos.length})`}>
            <div className="row"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, description or topic" />
              <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: 'auto' }}><option value="pushed">Recently updated</option><option value="stars">Most stars</option><option value="name">Name</option></select>
              <label className="muted"><input type="checkbox" checked={showForks} onChange={(e) => setShowForks(e.target.checked)} style={{ width: 'auto', margin: '0 6px 0 0' }} />Include forks</label></div>
            <div className="row"><button className="btn ghost" disabled={!picked.length} onClick={() => importRepos(gh.repos.filter((r) => picked.includes(r.name)))}>Add selected as projects ({picked.length})</button>
              <button className="btn ghost" onClick={() => importRepos(repos)}>Add all shown as projects</button></div>
            {note && <p className="muted">{note}</p>}
            <div className="repo-grid">
              {repos.map((r) => (
                <div key={r.name} className={`repo ${picked.includes(r.name) ? 'on' : ''}`}>
                  <div className="row between"><b><a href={r.url} target="_blank" rel="noreferrer">{r.name}</a></b><input type="checkbox" checked={picked.includes(r.name)} onChange={() => toggleRepo(r.name)} aria-label={`Select ${r.name}`} style={{ width: 'auto', margin: 0 }} /></div>
                  <p className="muted">{r.description || 'No description'}</p>
                  <div className="chips">{r.language && <Chip tone="good">{r.language}</Chip>}{r.fork && <Chip>fork</Chip>}{r.archived && <Chip tone="warn">archived</Chip>}{r.license && <Chip>{r.license}</Chip>}{r.topics.slice(0, 4).map((t) => <Chip key={t}>{t}</Chip>)}</div>
                  <p className="muted">★ {r.stars} · forks {r.forks} · updated {ago(r.pushedAt)}{r.homepage && <> · <a href={r.homepage} target="_blank" rel="noreferrer">live</a></>}</p>
                </div>
              ))}
              {!repos.length && <p className="muted">No repositories match.</p>}
            </div>
          </Card>
        </>
      )}

      <Card title="LinkedIn links (profile and posts)">
        <input value={li.profile} onChange={(e) => setLi({ ...li, profile: e.target.value })} placeholder="Your LinkedIn profile link, e.g. https://www.linkedin.com/in/your-name" />
        <textarea rows={3} value={li.posts} onChange={(e) => setLi({ ...li, posts: e.target.value })} placeholder="Post links (https://www.linkedin.com/posts/...), one per line" />
        <button className="btn" onClick={fetchLinkedin} disabled={liBusy || (!li.profile.trim() && !li.posts.trim())}>{liBusy ? 'Fetching...' : 'Fetch LinkedIn previews'}</button>
        {liErr && <p className="error">{liErr}</p>}
        {liRes && liRes.blocked > 0 && <p className="muted">LinkedIn blocked the server for {liRes.blocked} link(s), so only the information inside the link is shown. LinkedIn does not allow reading profiles or posts automatically. Use the data export below to see everything.</p>}
        <div className="post-grid">
          {liRes && liRes.items.map((i) => (
            <div key={i.url} className="post-card">
              {i.ok === false ? <p className="error">{i.error}</p> : (
                <>
                  <Chip>{i.kind}</Chip>
                  <Media image={i.image} video={i.video} />
                  <b>{i.title}</b>{i.author && <span className="muted"> · {i.author}</span>}
                  {i.description && <p>{i.description}</p>}
                  <a href={i.url} target="_blank" rel="noreferrer">Open on LinkedIn</a>
                </>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card title="LinkedIn data export (full profile and all posts)">
        <p className="muted">In LinkedIn: Settings &amp; Privacy &rarr; Data privacy &rarr; Get a copy of your data. Unzip it, then select <b>Profile.csv</b>, <b>Positions.csv</b>, <b>Education.csv</b>, <b>Skills.csv</b>, <b>Certifications.csv</b> and <b>Shares.csv</b> (your posts). The files are read in your browser and are not uploaded.</p>
        <input type="file" accept=".csv" multiple onChange={(e) => e.target.files.length && readExport([...e.target.files])} />
        {exp && (
          <>
            <h3 className="sub">{exp.profile.name || 'Your profile'}</h3>
            {exp.profile.headline && <p><b>{exp.profile.headline}</b></p>}
            <p className="muted">{[exp.profile.location, exp.profile.industry].filter(Boolean).join(' · ')}</p>
            {exp.profile.summary && <p>{exp.profile.summary}</p>}
            {exp.skills.length > 0 && <><h3 className="sub">Skills ({exp.skills.length})</h3><div className="chips">{exp.skills.map((s) => <Chip key={s}>{s}</Chip>)}</div></>}
            {exp.positions.length > 0 && <><h3 className="sub">Experience</h3>{exp.positions.map((p, i) => <p key={i}><b>{p.title}</b> at {p.company} <span className="muted">{p.from} - {p.to || 'present'}{p.location ? ' · ' + p.location : ''}</span><br />{p.desc}</p>)}</>}
            {exp.education.length > 0 && <><h3 className="sub">Education</h3>{exp.education.map((e, i) => <p key={i}><b>{e.school}</b> {e.degree} <span className="muted">{e.from} - {e.to}</span></p>)}</>}
            {exp.certs.length > 0 && <><h3 className="sub">Certifications</h3>{exp.certs.map((c, i) => <p key={i}><b>{c.name}</b> <span className="muted">{c.authority}</span> {c.url && <a href={c.url} target="_blank" rel="noreferrer">link</a>}</p>)}</>}
            {exp.posts.length > 0 && <><h3 className="sub">Posts ({exp.posts.length})</h3>
              <div className="post-grid">{exp.posts.map((p, i) => (
                <div key={i} className="post-card"><span className="muted">{p.date}</span>
                  <Media image={isImage(p.media) ? p.media : ''} video={isVideo(p.media) ? p.media : ''} link={p.media} />
                  {p.text && <p>{p.text}</p>}
                  {p.media && !isImage(p.media) && !isVideo(p.media) && <a href={p.media} target="_blank" rel="noreferrer">Open media</a>}
                  {p.shared && <p><a href={p.shared} target="_blank" rel="noreferrer">Shared link</a></p>}
                  {p.link && <a href={p.link} target="_blank" rel="noreferrer">Open post</a>}
                </div>))}</div></>}
            <div className="row"><button className="btn ghost" onClick={() => { const add = exp.skills.filter((s) => !skills.includes(s)); set({ skills: [...skills, ...add] }); }}>Add these skills to my skills</button></div>
          </>
        )}
      </Card>

      <Card title="Paste profile or CV text (optional)">
        <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste About, Experience and Skills sections..." />
        <input type="file" accept=".txt" onChange={(e) => e.target.files[0]?.text().then(setText)} />
      </Card>

      <button className="btn" onClick={analyze} disabled={busy}>{busy ? 'Analyzing...' : 'Analyze profile'}</button>
      {found && (
        <div className="grid two">
          <Card title="Skills detected">
            <div className="chips">{found.map((s) => <Chip key={s} tone="good">{s}</Chip>)}{!found.length && <p className="muted">No known skills found.</p>}</div>
            {found.length > 0 && <button className="btn" onClick={addAll}>Add to my skills</button>}
          </Card>
          <Card title="Suggested careers">
            {rankCareers(found, careers).slice(0, 3).map((r) => <Bar key={r.career.name} label={r.career.name} pct={r.pct} />)}
          </Card>
        </div>
      )}
    </Page>
  );
}

export function RepoCheck() {
  const [user, setUser] = useState('');
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const run = async () => {
    setErr('');
    try {
      const repos = (await fetchGithub(user)).repos.filter((r) => !r.fork).slice(0, 24);
      const year = Date.now() - 365 * 864e5;
      setRows(repos.map((r) => {
        const checks = [
          ['Description', !!r.description], ['Topics', r.topics.length > 0], ['License', !!r.license],
          ['Active this year', new Date(r.pushedAt) > year], ['Homepage/demo', !!r.homepage], ['Has stars or forks', r.stars + r.forks > 0],
        ];
        return { name: r.name, checks, pct: Math.round((checks.filter((c) => c[1]).length / checks.length) * 100) };
      }));
    } catch (e) { setErr(e.message); }
  };
  return (
    <Page title="GitHub Repository Quality Check" hint="Scores each original repo on documentation, activity and discoverability.">
      <div className="row"><input value={user} onChange={(e) => setUser(e.target.value)} placeholder="GitHub link or username" /><button className="btn" onClick={run}>Check repos</button></div>
      {err && <p className="error">{err}</p>}
      <div className="grid two">
        {rows?.map((r) => (
          <Card key={r.name} title={r.name}>
            <Bar pct={r.pct} tone={r.pct > 60 ? 'good' : 'warn'} />
            <div className="chips">{r.checks.filter((c) => !c[1]).map((c) => <Chip key={c[0]} tone="warn">Add: {c[0]}</Chip>)}</div>
          </Card>
        ))}
      </div>
    </Page>
  );
}
