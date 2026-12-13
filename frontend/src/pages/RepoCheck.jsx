import { useState } from 'react';
import { Page, Card, Chip, Bar } from '../components/ui';
import { api } from '../services/api';

// How repository quality is defined: six checks, each worth 1 of 6 points (about 16.7%). All six = 100%.
const CHECKS = [
  { label: 'Description', test: (r) => !!r.description, means: 'The "About" box has a short description of the project.', fix: 'Repository page, gear icon next to "About", Description.' },
  { label: 'Topics', test: (r) => r.topics.length > 0, means: 'At least one topic tag (for example react, nodejs) so people can find the repository.', fix: 'Gear icon next to "About", Topics.' },
  { label: 'License', test: (r) => !!r.license, means: 'GitHub detects a license file (MIT, Apache-2.0, ...). Without one, nobody is allowed to reuse the code.', fix: 'Add a file named LICENSE in the root of the repository.' },
  { label: 'Active this year', test: (r, now) => new Date(r.pushedAt) > now - 365 * 864e5, means: 'The last push was less than 12 months ago, so the project is maintained.', fix: 'Commit and push a change.' },
  { label: 'Homepage/demo', test: (r) => !!r.homepage, means: 'The "Website" field links to a live demo or the documentation.', fix: 'Gear icon next to "About", Website.' },
  { label: 'Stars or forks', test: (r) => r.stars + r.forks > 0, means: 'At least one star or fork: proof that someone found the project useful.', fix: 'Star the repository, or ask a teammate to star or fork it.' },
];

export function RepoCheck() {
  const [user, setUser] = useState(''), [rows, setRows] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const run = async () => {
    setErr(''); setBusy(true);
    try {
      const now = Date.now();
      const repos = (await api('/api/cc/github', { query: { user: user.trim() } })).repos.filter((r) => !r.fork).slice(0, 24);
      setRows(repos.map((r) => {
        const checks = CHECKS.map((c) => ({ label: c.label, ok: c.test(r, now) }));
        return { name: r.name, url: r.url, checks, pct: Math.round((checks.filter((c) => c.ok).length / CHECKS.length) * 100) };
      }));
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const average = rows && rows.length ? Math.round(rows.reduce((sum, r) => sum + r.pct, 0) / rows.length) : 0;

  return (
    <Page title="GitHub Repository Quality Check" hint="Scores each of your original repositories on documentation, activity and discoverability.">
      <Card title="How is repository quality defined?">
        <p>Every original repository (forks are skipped) is tested with the {CHECKS.length} checks below. Each check is worth 1 point out of {CHECKS.length}, so one check is about 16.7%. A repository that passes all of them scores <b>100%</b>.</p>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Check</th><th>What counts</th><th>How to fix it</th></tr></thead>
            <tbody>{CHECKS.map((c) => <tr key={c.label}><td><b>{c.label}</b></td><td>{c.means}</td><td className="muted">{c.fix}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>

      <div className="row">
        <input value={user} onChange={(e) => setUser(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && user.trim() && run()} placeholder="GitHub link or username" aria-label="GitHub link or username" />
        <button className="btn" disabled={busy || !user.trim()} onClick={run}>{busy ? 'Checking...' : 'Check repos'}</button>
      </div>
      {err && <p className="error" role="alert">{err}</p>}
      {rows && !rows.length && <p className="muted">No original public repositories found.</p>}
      {rows && rows.length > 0 && <Card title={`Average quality: ${average}%`}><Bar pct={average} tone={average > 60 ? 'good' : 'warn'} />{average === 100 && <Chip tone="good">All repositories pass every check</Chip>}</Card>}
      <div className="grid two">
        {rows?.map((r) => (
          <Card key={r.name} title={r.name}>
            <Bar pct={r.pct} tone={r.pct === 100 ? 'good' : r.pct > 60 ? '' : 'warn'} />
            <div className="chips">{r.checks.map((c) => <Chip key={c.label} tone={c.ok ? 'good' : 'warn'}>{c.ok ? c.label : `Add: ${c.label}`}</Chip>)}</div>
            <a href={r.url} target="_blank" rel="noreferrer">Open on GitHub</a>
          </Card>
        ))}
      </div>
    </Page>
  );
}