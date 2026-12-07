import { useApp } from '../context/AppContext';
import { Page, Card, Chip, Bar, SkillPicker, TargetSelect } from '../components/ui';
import { rankCareers, matchCareer } from '../utils/scoring';

export function Recommend() {
  const { skills, careers, set } = useApp();
  const ranked = rankCareers(skills, careers);
  return (
    <Page title="Skills to Career" hint="Select your skills. Matches use cosine similarity between your skills and each career's requirements.">
      <Card title={`Your skills (${skills.length})`}><SkillPicker /></Card>
      {skills.length > 0 && (
        <div className="grid three">
          {ranked.slice(0, 6).map(({ career, pct, have }) => (
            <Card key={career.name}>
              <h3>{career.icon} {career.name}</h3>
              <Bar pct={pct} tone={pct > 60 ? 'good' : ''} />
              <p className="muted">{have.length} of {career.skills.length} required skills matched</p>
              <button className="btn ghost" onClick={() => set({ target: career.name })}>Set as target</button>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

export function GapAnalysis() {
  const { skills, target, careers } = useApp();
  const career = careers.find((c) => c.name === target);
  const m = career && matchCareer(skills, career);
  return (
    <Page title="Skill Gap Analysis" hint="Choose a career to see what you have and what to learn.">
      <Card><TargetSelect /></Card>
      {m && (
        <div className="grid three">
          <Card title="Required"><div className="chips">{career.skills.map((s) => <Chip key={s}>{s}</Chip>)}</div></Card>
          <Card title="You have"><div className="chips">{m.have.map((s) => <Chip key={s} tone="good">{s}</Chip>)}{!m.have.length && <p className="muted">None yet.</p>}</div></Card>
          <Card title="Learn next"><div className="chips">{m.missing.map((s) => <Chip key={s} tone="warn">{s}</Chip>)}{!m.missing.length && <p>You cover everything.</p>}</div></Card>
        </div>
      )}
    </Page>
  );
}
