import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Page, Card, Chip, TargetSelect } from '../components/ui';
import { matchCareer } from '../utils/scoring';

export function Roadmap() {
  const { skills, target, careers } = useApp();
  const [months, setMonths] = useState(3);
  const career = careers.find((c) => c.name === target);
  const missing = career ? matchCareer(skills, career).missing : [];
  const weeksEach = Math.max(1, Math.floor((months * 4) / (missing.length || 1)));
  return (
    <Page title="Learning Roadmap" hint="A step-by-step plan with free resources.">
      <Card>
        <TargetSelect />
        <label>Job-ready in <b>{months}</b> months <input type="range" min="1" max="12" value={months} onChange={(e) => setMonths(+e.target.value)} /></label>
      </Card>
      <div className="timeline">
        {missing.map((s, i) => (
          <Card key={s} title={`Weeks ${i * weeksEach + 1}-${(i + 1) * weeksEach}: ${s}`}>
            <a href={`https://www.freecodecamp.org/news/search?query=${encodeURIComponent(s)}`} target="_blank" rel="noreferrer">freeCodeCamp: {s}</a><br />
            <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(s + ' full course')}`} target="_blank" rel="noreferrer">YouTube full courses</a><br />
            <a href="https://roadmap.sh" target="_blank" rel="noreferrer">roadmap.sh overview</a>
          </Card>
        ))}
        {career && !missing.length && <Card><p>No gaps left. Focus on projects and interviews.</p></Card>}
      </div>
    </Page>
  );
}

export function Quiz() {
  const { questions, quiz, set } = useApp();
  const [skill, setSkill] = useState(null);
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const qs = skill ? questions[skill] : [];
  const done = skill && i >= qs.length;

  const answer = (idx) => {
    const right = correct + (idx === qs[i][2] ? 1 : 0);
    setCorrect(right);
    if (i + 1 >= qs.length) set({ quiz: { ...quiz, [skill]: right / qs.length } });
    setI(i + 1);
  };
  const start = (s) => { setSkill(s); setI(0); setCorrect(0); };

  return (
    <Page title="Skill Proficiency Quiz" hint="Verified quiz results raise your Career Readiness Score.">
      {!skill || done ? (
        <Card title={done ? `Result: ${correct}/${qs.length} in ${skill}` : 'Pick a skill'}>
          <div className="chips">
            {Object.keys(questions).map((s) => (
              <Chip key={s} tone={quiz[s] >= 0.67 ? 'good' : ''} onClick={() => start(s)}>{s}{quiz[s] != null && ` ${Math.round(quiz[s] * 100)}%`}</Chip>
            ))}
          </div>
        </Card>
      ) : (
        <Card title={`${skill}: question ${i + 1} of ${qs.length}`}>
          <p><b>{qs[i][0]}</b></p>
          {qs[i][1].map((o, idx) => <button key={o} className="btn ghost block" onClick={() => answer(idx)}>{o}</button>)}
        </Card>
      )}
    </Page>
  );
}
