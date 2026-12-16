import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { INTERVIEW, JOBS } from '../data/careers';
import { Page, Card, Chip, Bar } from '../components/ui';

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
