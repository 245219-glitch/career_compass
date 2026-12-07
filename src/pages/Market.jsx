import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Page, Card, Bar } from '../components/ui';

export function Market() {
  const { careers } = useApp();
  const [region, setRegion] = useState('pk');
  const sorted = [...careers].sort((a, b) => b.demand[region] - a.demand[region]);
  const skillCount = {};
  careers.forEach((c) => c.skills.forEach((s) => (skillCount[s] = (skillCount[s] || 0) + 1)));
  const topSkills = Object.entries(skillCount).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return (
    <Page title="Market Demand Insights" hint="Sample demand index (0-100). Connect a job-market API for live numbers.">
      <div className="row">
        <button className={`btn ${region === 'pk' ? '' : 'ghost'}`} onClick={() => setRegion('pk')}>Pakistan</button>
        <button className={`btn ${region === 'global' ? '' : 'ghost'}`} onClick={() => setRegion('global')}>Global</button>
      </div>
      <div className="grid two">
        <Card title="In-demand careers">{sorted.map((c) => <Bar key={c.name} label={`${c.icon} ${c.name}`} pct={c.demand[region]} />)}</Card>
        <Card title="Skills most careers ask for">{topSkills.map(([s, n]) => <Bar key={s} label={s} pct={Math.round((n / careers.length) * 100)} />)}</Card>
      </div>
    </Page>
  );
}

export function Salary() {
  const { careers } = useApp();
  const [name, setName] = useState(careers[0].name);
  const [lvl, setLvl] = useState(0);
  const [region, setRegion] = useState('pk');
  const c = careers.find((x) => x.name === name) || careers[0];
  const v = region === 'pk' ? c.salary[lvl] : c.usd[lvl];
  const fmt = (n) => (region === 'pk' ? `PKR ${Math.round(n)}k / month` : `USD ${Math.round(n)}k / year`);
  return (
    <Page title="Salary Range Estimator" hint="Estimates by career, experience level and region.">
      <Card>
        <select value={name} onChange={(e) => setName(e.target.value)}>{careers.map((x) => <option key={x.name}>{x.name}</option>)}</select>
        <select value={lvl} onChange={(e) => setLvl(+e.target.value)}><option value={0}>Junior (0-2 yrs)</option><option value={1}>Mid (3-5 yrs)</option><option value={2}>Senior (6+ yrs)</option></select>
        <select value={region} onChange={(e) => setRegion(e.target.value)}><option value="pk">Pakistan</option><option value="global">Global</option></select>
      </Card>
      <Card className="center"><h2 className="big">{fmt(v * 0.85)} to {fmt(v * 1.15)}</h2><p className="muted">Typical range around {fmt(v)}</p></Card>
    </Page>
  );
}
