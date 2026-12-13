import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Page, Card, Chip, Bar } from '../components/ui';
import CareerPicker from '../components/CareerPicker';
import AiNote from '../components/AiNote';
import { useAiRequest } from '../hooks/useAi';
import { aiMarket, aiMarketOverview } from '../services/aiService';

const TREND = { rising: ['Rising', 'good'], stable: ['Stable', ''], declining: ['Declining', 'warn'] };
const LEVELS = ['Junior (0-2 yrs)', 'Mid (3-5 yrs)', 'Senior (6+ yrs)'];
const money = (n, region) => (region === 'pk' ? `PKR ${Math.round(n)}k / month` : `USD ${Math.round(n)}k / year`);

// Skills that most catalog careers ask for (only used when the AI is not available).
function catalogHotSkills(careers) {
  const count = {};
  careers.forEach((c) => c.skills.forEach((s) => { count[s] = (count[s] || 0) + 1; }));
  return Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => ({ name, pct: Math.round((n / careers.length) * 100) }));
}

// Market demand and salary in one page, written by the AI (Groq). Salary is part of the career details, not a separate page.
export function Market() {
  const { careers, target, set } = useApp();
  const [region, setRegion] = useState('pk'), [level, setLevel] = useState(0);
  const names = useMemo(() => careers.map((c) => c.name), [careers]);
  const overview = useAiRequest(names.length ? 'overview|' + names.join(',') : null, (refresh) => aiMarketOverview(names, refresh));
  const detail = useAiRequest(target ? 'market|' + target : null, (refresh) => aiMarket(target, refresh));

  const catalogCareer = careers.find((c) => c.name === target);
  const rows = overview.data ? overview.data.careers : careers.map((c) => ({ name: c.name, pk: c.demand.pk, global: c.demand.global }));
  const hotSkills = overview.data ? overview.data.hotSkills : catalogHotSkills(careers);
  const sorted = [...rows].sort((a, b) => b[region] - a[region]);
  const iconOf = (name) => (careers.find((c) => c.name === name) || {}).icon || '';
  const info = detail.data || (detail.error && catalogCareer ? { career: catalogCareer.name, demand: catalogCareer.demand, salary: { pkr: catalogCareer.salary, usd: catalogCareer.usd }, hotSkills: catalogCareer.skills.slice(0, 6), roles: [], summary: '' } : null);
  const typical = info ? info.salary[region === 'pk' ? 'pkr' : 'usd'][level] : 0;

  return (
    <Page title="Market Demand & Salary" hint="Demand and salary estimates for Pakistan and the global market, written by the AI.">
      <div className="row">
        <button className={`btn ${region === 'pk' ? '' : 'ghost'}`} onClick={() => setRegion('pk')}>Pakistan</button>
        <button className={`btn ${region === 'global' ? '' : 'ghost'}`} onClick={() => setRegion('global')}>Global</button>
      </div>

      <div className="grid two">
        <Card title="In-demand careers">
          {sorted.map((c) => <Bar key={c.name} label={`${iconOf(c.name)} ${c.name}${c.trend ? ` (${c.trend})` : ''}`} pct={c[region]} />)}
          <AiNote loading={overview.loading} error={overview.error} data={overview.data} onRefresh={overview.reload} usingFallback />
        </Card>
        <Card title="Skills most careers ask for">
          {hotSkills.map((s) => <Bar key={s.name} label={s.name} pct={s.pct} />)}
        </Card>
      </div>

      <Card title="Demand and salary for one career">
        <CareerPicker value={target} onPick={(name) => set({ target: name })} />
        <AiNote loading={detail.loading} error={detail.error} data={detail.data} onRefresh={detail.reload} usingFallback={!!catalogCareer} />
        {!target && <p className="muted">Choose a career above, or type any domain, to see its demand and salary.</p>}
        {info && (
          <div>
            <h2>{info.career} {info.trend && <Chip tone={TREND[info.trend][1]}>{TREND[info.trend][0]}</Chip>}</h2>
            {info.summary && <p>{info.summary}</p>}
            <Bar label="Demand in Pakistan" pct={info.demand.pk} />
            <Bar label="Demand worldwide" pct={info.demand.global} />
            <div className="row">
              <select value={level} onChange={(e) => setLevel(+e.target.value)} aria-label="Experience level">{LEVELS.map((l, i) => <option key={l} value={i}>{l}</option>)}</select>
            </div>
            <div className="center">
              <h2 className="big">{money(typical * 0.85, region)} to {money(typical * 1.15, region)}</h2>
              <p className="muted">Typical salary around {money(typical, region)} ({region === 'pk' ? 'Pakistan' : 'global'})</p>
            </div>
            {info.hotSkills.length > 0 && <div><h3>Skills employers ask for</h3><div className="chips">{info.hotSkills.map((s) => <Chip key={s} tone="good">{s}</Chip>)}</div></div>}
            {info.roles.length > 0 && <div><h3>Common job titles</h3><div className="chips">{info.roles.map((r) => <Chip key={r}>{r}</Chip>)}</div></div>}
          </div>
        )}
      </Card>
    </Page>
  );
}