import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Page, Card, Chip, Bar } from '../components/ui';
import { matchCareer } from '../utils/scoring';

// Each rule: [label, regex that proves it, advice if missing]
export const RULES = [
  ['Testing', /test|jest|pytest|vitest|cypress/i, 'Add unit and integration tests; aim for a visible coverage badge.'],
  ['Deployment', /docker|vercel|netlify|aws|render|heroku|kubernetes/i, 'Containerize with Docker and deploy a live demo link.'],
  ['CI/CD', /ci\/cd|github actions|pipeline|jenkins/i, 'Add a GitHub Actions workflow that runs tests and linting on every push.'],
  ['Documentation', /readme|docs|swagger|openapi/i, 'Write a README with setup steps, screenshots and API docs.'],
  ['Authentication', /auth|jwt|oauth|login/i, 'Add secure authentication (JWT or OAuth) if the app has users.'],
  ['Version control', /git/i, 'Use Git with meaningful commits and feature branches.'],
  ['Architecture', /mvc|layer|clean|microservice|component|modular/i, 'Describe and apply a clear structure (MVC, layered, or component-based).'],
];

export function ProjectReview() {
  const { projects, set } = useApp();
  const [f, setF] = useState({ name: '', desc: '', lang: '', ide: '', stack: '' });
  const [out, setOut] = useState(null);
  const upd = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const review = (e) => {
    e.preventDefault();
    const blob = Object.values(f).join(' ');
    const results = RULES.map(([label, re, tip]) => ({ label, ok: re.test(blob), tip }));
    const pct = Math.round((results.filter((r) => r.ok).length / RULES.length) * 100);
    setOut({ results, pct });
    set({ projects: [...projects.filter((p) => p.name !== f.name), { name: f.name, desc: f.desc, score: pct }] });
  };

  return (
    <Page title="Project Review" hint="See your project the way a software house would. Mention tools in the description and stack to get credit.">
      <div className="grid two">
        <form className="card" onSubmit={review}>
          <input placeholder="Project name" value={f.name} onChange={upd('name')} required />
          <textarea rows={4} placeholder="What does it do? Mention testing, deployment, docs, auth..." value={f.desc} onChange={upd('desc')} required />
          <input placeholder="Language (e.g. JavaScript)" value={f.lang} onChange={upd('lang')} />
          <input placeholder="IDE (e.g. VS Code)" value={f.ide} onChange={upd('ide')} />
          <input placeholder="Tech stack (e.g. React, Node, MongoDB)" value={f.stack} onChange={upd('stack')} />
          <button className="btn">Review project</button>
        </form>
        <Card title="Industry verdict">
          {!out ? <p className="muted">Submit a project to see feedback.</p> : <>
            <Bar pct={out.pct} tone={out.pct > 60 ? 'good' : 'warn'} label="Industry readiness" />
            {out.results.map((r) => (
              <p key={r.label}><Chip tone={r.ok ? 'good' : 'warn'}>{r.ok ? 'Covered' : 'Missing'}</Chip> <b>{r.label}</b>{!r.ok && <><br /><span className="muted">{r.tip}</span></>}</p>
            ))}
          </>}
        </Card>
      </div>
      {projects.length > 0 && <Card title="Saved projects">{projects.map((p) => <Bar key={p.name} label={p.name} pct={p.score} />)}</Card>}
    </Page>
  );
}

export function ProjectIdeas() {
  const { skills, target, careers } = useApp();
  const career = careers.find((c) => c.name === target);
  const missing = career ? matchCareer(skills, career).missing : [];
  const ideas = missing.map((s, i) => [
    `${s} practice project`,
    ['Build a task manager', 'Create a job-tracker dashboard', 'Make a personal finance tracker', 'Develop a blog with comments'][i % 4] + ` that showcases ${s}.`,
  ]);
  return (
    <Page title="Project Idea Generator" hint="Ideas that fill your skill gaps for the target career.">
      {!career && <Card><p>Choose a target career on the Dashboard first.</p></Card>}
      <div className="grid three">
        {ideas.map(([t, d]) => <Card key={t} title={t}><p>{d}</p></Card>)}
      </div>
    </Page>
  );
}
