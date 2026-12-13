import { useApp } from '../context/AppContext';
import { Page, Card, Chip, Bar, SkillPicker } from '../components/ui';
import CareerPicker from '../components/CareerPicker';
import AiNote from '../components/AiNote';
import { useCareerSkills } from '../hooks/useAi';
import { rankCareers } from '../utils/scoring';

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

const LEVELS = [['core', 'Core skills'], ['important', 'Important skills'], ['bonus', 'Bonus skills']];

// Pick any career or domain: the AI lists the skills it needs and the page compares them with the student's skills.
export function GapAnalysis() {
  const { skills, target, careers, set } = useApp();
  const required = useCareerSkills(target, careers.find((c) => c.name === target));
  const mine = new Set(skills.map((s) => s.toLowerCase()));
  const have = required.skills.filter((s) => mine.has(s.name.toLowerCase()));
  const missing = required.skills.filter((s) => !mine.has(s.name.toLowerCase()));
  const pct = required.skills.length ? Math.round((have.length / required.skills.length) * 100) : 0;
  return (
    <Page title="Skill Gap Analysis" hint="Choose a career, or type any domain. The AI lists the skills it needs and you see what to learn next.">
      <Card>
        <CareerPicker value={target} onPick={(name) => set({ target: name })} />
        <AiNote loading={required.loading} error={required.error} data={required.data} onRefresh={required.reload} usingFallback={required.source === 'catalog'} />
      </Card>
      {required.skills.length > 0 && (
        <>
          <Card><Bar label={`You match ${have.length} of ${required.skills.length} skills for ${target}`} pct={pct} tone={pct > 60 ? 'good' : ''} /></Card>
          <div className="grid three">
            <Card title="Required">
              {LEVELS.map(([lvl, label]) => {
                const list = required.skills.filter((s) => s.level === lvl);
                return list.length ? <div key={lvl}><p className="muted">{label}</p><div className="chips">{list.map((s) => <Chip key={s.name}>{s.name}</Chip>)}</div></div> : null;
              })}
            </Card>
            <Card title="You have"><div className="chips">{have.map((s) => <Chip key={s.name} tone="good">{s.name}</Chip>)}{!have.length && <p className="muted">None yet.</p>}</div></Card>
            <Card title="Learn next">
              <div className="chips">{missing.map((s) => <Chip key={s.name} tone="warn">{s.name}</Chip>)}{!missing.length && <p>You cover everything.</p>}</div>
              {missing.filter((s) => s.why).slice(0, 5).map((s) => <p key={s.name} className="muted"><b>{s.name}:</b> {s.why}</p>)}
            </Card>
          </div>
        </>
      )}
    </Page>
  );
}