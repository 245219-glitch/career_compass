import { useApp } from '../context/AppContext';
import { Page, Card, Ring, Bar, TargetSelect } from '../components/ui';
import { matchCareer, readinessScore } from '../utils/scoring';

export default function Dashboard() {
  const app = useApp();
  const { skills, target, careers, quiz, github, projects, history, set } = app;
  const score = readinessScore(app);
  const career = careers.find((c) => c.name === target);
  const m = career && matchCareer(skills, career);
  const snapshot = () => set({ history: [...history, { date: new Date().toLocaleDateString(), score, skills: skills.length }] });
  const parts = [
    ['Skills', m ? Math.round((m.have.length / career.skills.length) * 100) : 0],
    ['Quizzes', Math.round((Object.values(quiz).reduce((a, b) => a + b, 0) / (Object.keys(quiz).length || 1)) * 100)],
    ['GitHub', github ? Math.min(100, github.repos * 10) : 0],
    ['Projects', Math.min(100, Math.round((projects.length / 3) * 100))],
  ];
  return (
    <Page title="Your Career Readiness" hint="One score that combines skills, quizzes, GitHub activity and projects.">
      <div className="grid two">
        <Card className="center">
          <Ring value={score} size={190} />
          <p className="muted">{career ? `Readiness for ${career.name}` : 'Pick a target career to start scoring'}</p>
          <TargetSelect />
          <button className="btn" onClick={snapshot} disabled={!career}>Save progress snapshot</button>
        </Card>
        <Card title="What makes up the score">
          {parts.map(([l, p]) => <Bar key={l} label={l} pct={p} />)}
          <p className="muted">Weights: skills 50, quizzes 20, GitHub 15, projects 15.</p>
        </Card>
      </div>
      <div className="grid two">
        <Card title="Next steps">
          {!skills.length && <p>Add your skills under <b>Skills to Career</b>.</p>}
          {m?.missing.slice(0, 4).map((s) => <p key={s}>Learn <b>{s}</b> to move closer to {career.name}.</p>)}
          {career && !github && <p>Analyze your GitHub to add up to 15 points.</p>}
          {projects.length < 3 && <p>Review a project: {3 - projects.length} more to max out that part.</p>}
        </Card>
        <Card title="Progress tracker">
          {!history.length ? <p className="muted">Save a snapshot to start tracking.</p> :
            history.map((h, i) => <Bar key={i} label={h.date} pct={h.score} />)}
        </Card>
      </div>
    </Page>
  );
}
