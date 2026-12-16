import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ALL_SKILLS } from '../data/careers';
import { Page, Card, Chip, Ring, download } from '../components/ui';
import CareerPicker from '../components/CareerPicker';
import { extractSkills } from '../utils/scoring';
import { aiCv } from '../services/aiService';

const PRIORITY_TONE = { high: 'warn', medium: '', low: 'good' };

// CV Analyzer: an instant rule-based ATS check, plus a full AI review (Groq) for the role the student is aiming at.
export function CvTools() {
  const { user, skills, target, set } = useApp();
  const [cv, setCv] = useState('');
  const [result, setResult] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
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
  const quickScore = Math.round((checks.filter((c) => c[1]).length / checks.length) * 100);

  const analyze = async (refresh) => {
    setBusy(true); setErr('');
    try { setResult(await aiCv(cv, target, refresh)); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const build = () => download('cv.html', `<html><body style="font-family:sans-serif;max-width:700px;margin:auto"><h1>${user.name}</h1><p>${user.email}</p><h2>Skills</h2><p>${skills.join(', ')}</p><h2>Details</h2><pre style="white-space:pre-wrap;font:inherit">${cv.replace(/</g, '&lt;')}</pre></body></html>`);

  return (
    <Page title="CV Analyzer & Builder" hint="Paste your CV text (or load a .txt file). You get an instant ATS check and a full AI review for your target role.">
      <div className="grid two">
        <Card title="Your CV">
          <textarea rows={12} value={cv} onChange={(e) => setCv(e.target.value)} placeholder="Paste CV text here..." />
          <input type="file" accept=".txt" onChange={(e) => e.target.files[0]?.text().then(setCv)} />
          <p className="muted">Target role for the AI review (optional):</p>
          <CareerPicker value={target} onPick={(name) => set({ target: name })} />
          <div className="row">
            <button className="btn" onClick={() => analyze(!!result)} disabled={cv.trim().length < 150 || busy}>{busy ? 'Asking the AI...' : result ? 'Analyze again' : 'Analyze with AI'}</button>
            <button className="btn ghost" onClick={build} disabled={!cv}>Download CV</button>
          </div>
          {err && <p className="error" role="alert">{err}</p>}
          <p className="muted">The CV text is sent to the Groq AI service for the review. CareerCompass does not save it.</p>
        </Card>
        <Card title="Quick ATS check" className="center">
          <Ring value={quickScore} />
          {checks.filter((c) => !c[1]).map((c) => <p key={c[0]}><Chip tone="warn">Fix</Chip> {c[2]}</p>)}
        </Card>
      </div>

      {result && (
        <>
          <div className="grid two">
            <Card title="AI score" className="center">
              <Ring value={result.score} />
              <p><b>{result.verdict}</b></p>
              <p>{result.summary}</p>
              <p className="muted">Reviewed for: {result.target || 'a general CV'} ({result.model}{result.cached ? ', saved answer' : ''})</p>
            </Card>
            <Card title="Strengths">
              <ul>{result.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
              {result.missingKeywords.length > 0 && <div><h3>Keywords to add</h3><div className="chips">{result.missingKeywords.map((k) => <Chip key={k} tone="warn">{k}</Chip>)}</div></div>}
            </Card>
          </div>
          <Card title="What to improve">
            {result.improvements.map((x) => (
              <div key={x.issue + x.section}>
                <p><Chip tone={PRIORITY_TONE[x.priority]}>{x.priority}</Chip> <Chip>{x.section}</Chip> <b>{x.issue}</b></p>
                <p className="muted">{x.fix}</p>
              </div>
            ))}
          </Card>
          {result.rewrites.length > 0 && (
            <Card title="Stronger wording">
              {result.rewrites.map((x) => <div key={x.before}><p className="muted">Before: {x.before}</p><p><b>After:</b> {x.after}</p></div>)}
            </Card>
          )}
          {result.suggestedSummary && (
            <Card title="Suggested professional summary">
              <p>{result.suggestedSummary}</p>
              <button className="btn ghost" onClick={() => navigator.clipboard.writeText(result.suggestedSummary)}>Copy</button>
            </Card>
          )}
        </>
      )}
    </Page>
  );
}
