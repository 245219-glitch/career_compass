import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Page, Card, Chip } from '../components/ui';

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