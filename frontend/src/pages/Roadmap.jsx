import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Page, Card, Chip } from '../components/ui';
import CareerPicker from '../components/CareerPicker';
import { aiRoadmap } from '../services/aiService';

// Resources come from the AI as search phrases, never as links, so no link can be invented or broken.
const resourceLink = ({ type, query }) => {
  const q = encodeURIComponent(query);
  if (type === 'video') return `https://www.youtube.com/results?search_query=${q}`;
  if (type === 'course') return `https://www.freecodecamp.org/news/search?query=${q}`;
  return `https://www.google.com/search?q=${q}`;
};
const TYPE_LABEL = { video: 'Video', course: 'Course', docs: 'Docs', practice: 'Practice', book: 'Book' };

// A personal learning plan written by the AI for any career or domain. The last roadmap is saved with the student's data.
export function Roadmap() {
  const { skills, target, set, roadmap } = useApp();
  const [months, setMonths] = useState(roadmap?.months || 3), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const plan = roadmap && target && roadmap.requestedFor === target ? roadmap : null;
  const have = new Set(skills.map((s) => s.toLowerCase()));

  const generate = async (refresh) => {
    setBusy(true); setErr('');
    try { set({ roadmap: { ...(await aiRoadmap(target, skills, months, refresh)), requestedFor: target } }); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <Page title="Learning Roadmap" hint="Pick any career or domain. The AI builds a step-by-step plan around the skills you already have.">
      <Card>
        <CareerPicker value={target} onPick={(name) => set({ target: name })} />
        <label>Job-ready in <b>{months}</b> month{months > 1 ? 's' : ''} <input type="range" min="1" max="12" value={months} onChange={(e) => setMonths(+e.target.value)} /></label>
        <div className="row">
          <button className="btn" disabled={!target || busy} onClick={() => generate(!!plan)}>{busy ? 'Asking the AI...' : plan ? 'Create a new roadmap' : 'Create my roadmap'}</button>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        {!target && <p className="muted">Choose a career above first.</p>}
        {plan && <p className="muted">AI-generated plan for {plan.career} ({plan.months} month{plan.months > 1 ? 's' : ''}, {plan.model}). It is saved to your account.</p>}
      </Card>

      {plan && (
        <div className="timeline">
          {plan.summary && <Card><p>{plan.summary}</p></Card>}
          {plan.phases.map((p, i) => (
            <Card key={i} title={`Weeks ${p.weeks}: ${p.title}`}>
              <div className="chips">{p.skills.map((s) => <Chip key={s} tone={have.has(s.toLowerCase()) ? 'good' : 'warn'}>{s}</Chip>)}</div>
              {p.goals.length > 0 && <ul>{p.goals.map((g) => <li key={g}>{g}</li>)}</ul>}
              {p.practice && <p><b>Practice:</b> {p.practice}</p>}
              {p.resources.map((r) => <div key={r.type + r.query}><a href={resourceLink(r)} target="_blank" rel="noreferrer">{TYPE_LABEL[r.type]}: {r.query}</a></div>)}
            </Card>
          ))}
          {plan.finalProjects.length > 0 && <Card title="Portfolio projects to finish with"><ul>{plan.finalProjects.map((p) => <li key={p}>{p}</li>)}</ul></Card>}
        </div>
      )}
    </Page>
  );
}