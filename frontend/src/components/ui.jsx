import { useApp } from '../context/AppContext';
import { ALL_SKILLS } from '../data/careers';
import { toggle } from '../utils/scoring';

export const Page = ({ title, hint, children }) => (
  <section className="page">
    <header className="page-head"><h1>{title}</h1>{hint && <p>{hint}</p>}</header>
    {children}
  </section>
);

export const Card = ({ title, children, className = '' }) => (
  <div className={`card ${className}`}>{title && <h3>{title}</h3>}{children}</div>
);

export const Chip = ({ children, tone = '', onClick, active }) => (
  <span className={`chip ${tone} ${active ? 'active' : ''}`} onClick={onClick} role={onClick ? 'button' : undefined}>{children}</span>
);

export const Bar = ({ pct, label, tone }) => (
  <div className="bar-row">
    {label && <span className="bar-label">{label}</span>}
    <div className="bar"><i className={tone} style={{ width: `${pct}%` }} /></div>
    <b>{pct}%</b>
  </div>
);

export function Ring({ value, size = 150 }) {
  const r = size / 2 - 12, circ = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="ring" aria-label={`Score ${value} out of 100`}>
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-fg"
        strokeDasharray={circ} strokeDashoffset={circ * (1 - value / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="55%" textAnchor="middle" className="ring-num">{value}</text>
    </svg>
  );
}

export function SkillPicker() {
  const { skills, set, careers } = useApp();
  const pool = [...new Set([...ALL_SKILLS, ...careers.flatMap((c) => c.skills), ...skills])].sort();
  const add = (e) => {
    e.preventDefault();
    const v = new FormData(e.target).get('skill').trim();
    if (v && !skills.some((s) => s.toLowerCase() === v.toLowerCase())) set({ skills: [...skills, v] });
    e.target.reset();
  };
  return (
    <div>
      <div className="chips">{pool.map((s) => <Chip key={s} active={skills.includes(s)} onClick={() => set({ skills: toggle(skills, s) })}>{s}</Chip>)}</div>
      <form className="row" onSubmit={add}><input name="skill" placeholder="Add another skill" /><button className="btn">Add skill</button></form>
    </div>
  );
}

export const TargetSelect = () => {
  const { careers, target, set } = useApp();
  return (
    <select value={target} onChange={(e) => set({ target: e.target.value })}>
      <option value="">Choose a target career</option>
      {careers.map((c) => <option key={c.name}>{c.name}</option>)}
    </select>
  );
};

export const download = (name, content, type = 'text/html') => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
};
