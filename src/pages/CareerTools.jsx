import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { INTERVIEW, JOBS } from '../data/careers';
import { ALL_SKILLS } from '../data/careers';
import { Page, Card, Chip, Bar, Ring, download } from '../components/ui';
import { extractSkills } from '../utils/scoring';

export function CvTools() {
  const { user, skills } = useApp();
  const [cv, setCv] = useState('');
  const words = cv.trim().split(/\s+/).filter(Boolean).length;
  const checks = [
    ['Email address', /\S+@\S+\.\S+/.test(cv), 'Add a professional email.'],
    ['Phone number', /\+?\d[\d\s-]{8,}/.test(cv), 'Add a phone number.'],
    ['Education section', /education|university|bachelor|degree/i.test(cv), 'Add an Education section.'],
    ['Experience or projects', /experience|project|internship/i.test(cv), 'Add Experience or Projects.'],
    ['Measurable results', /\d+\s?(%|x|users|ms)/i.test(cv), 'Quantify impact (e.g. "cut load time by 40%").'],
    ['Skills section', /skills/i.test(cv), 'Add a Skills section.'],
    ['Good length (200-700 words)', words >= 200 && words <= 700, 'Aim for one page: 200-700 words.'],
    ['Enough skill keywords', extractSkills(cv, ALL_SKILLS).length >= 5, 'List at least 5 relevant skills for ATS keywords.'],
  ];
  const score = Math.round((checks.filter((c) => c[1]).length / checks.length) * 100);
  const build = () => download('cv.html', `<html><body style="font-family:sans-serif;max-width:700px;margin:auto"><h1>${user.name}</h1><p>${user.email}</p><h2>Skills</h2><p>${skills.join(', ')}</p><h2>Details</h2><pre style="white-space:pre-wrap;font:inherit">${cv.replace(/</g, '&lt;')}</pre></body></html>`);
  return (
    <Page title="CV Analyzer & Builder" hint="Paste your CV text (or load a .txt file) for an ATS score and tips.">
      <div className="grid two">
        <Card title="Your CV">
          <textarea rows={12} value={cv} onChange={(e) => setCv(e.target.value)} placeholder="Paste CV text here..." />
          <input type="file" accept=".txt" onChange={(e) => e.target.files[0]?.text().then(setCv)} />
          <button className="btn" onClick={build} disabled={!cv}>Download CV</button>
        </Card>
        <Card title="ATS score" className="center">
          <Ring value={score} />
          {checks.filter((c) => !c[1]).map((c) => <p key={c[0]}><Chip tone="warn">Fix</Chip> {c[2]}</p>)}
        </Card>
      </div>
    </Page>
  );
}

export function Jobs() {
  const { skills } = useApp();
  const list = JOBS.map((j) => ({ ...j, pct: Math.round((j.skills.filter((s) => skills.includes(s)).length / j.skills.length) * 100) }))
    .sort((a, b) => b.pct - a.pct).slice(0, 9);
  return (
    <Page title="Job Matching" hint="Sample listings ranked by your skills. Plug in a jobs API for live results.">
      <div className="grid three">
        {list.map((j) => (
          <Card key={j.id}>
            <h3>{j.title}</h3><p className="muted">{j.company}, {j.city}</p>
            <Bar pct={j.pct} tone={j.pct > 50 ? 'good' : ''} />
            <div className="chips">{j.skills.map((s) => <Chip key={s} tone={skills.includes(s) ? 'good' : ''}>{s}</Chip>)}</div>
          </Card>
        ))}
      </div>
    </Page>
  );
}

export function Interview() {
  const { target } = useApp();
  const qs = [...(INTERVIEW[target] || []), ...INTERVIEW.default];
  const [i, setI] = useState(0);
  const [ans, setAns] = useState('');
  const [fb, setFb] = useState(null);
  const grade = () => {
    const w = ans.trim().split(/\s+/).length;
    const tips = [];
    if (w < 40) tips.push('Too short: aim for 60-120 words.');
    if (w > 200) tips.push('Too long: tighten to the key points.');
    if (!/\d/.test(ans)) tips.push('Add a concrete number or result.');
    if (!/(situation|task|action|result|because|so that)/i.test(ans)) tips.push('Use STAR: Situation, Task, Action, Result.');
    setFb(tips.length ? tips : ['Strong answer. Practice saying it out loud.']);
  };
  return (
    <Page title="Interview Preparation" hint={target ? `Questions for ${target}` : 'Set a target career for tailored questions.'}>
      <Card title={`Question ${i + 1} of ${qs.length}`}>
        <p><b>{qs[i]}</b></p>
        <textarea rows={5} value={ans} onChange={(e) => setAns(e.target.value)} placeholder="Type your answer..." />
        <div className="row">
          <button className="btn" onClick={grade}>Get feedback</button>
          <button className="btn ghost" onClick={() => { setI((i + 1) % qs.length); setAns(''); setFb(null); }}>Next question</button>
        </div>
        {fb?.map((t) => <p key={t}>💬 {t}</p>)}
        <p className="muted">Feedback is rule-based. Connect an LLM API for deeper critique.</p>
      </Card>
    </Page>
  );
}
