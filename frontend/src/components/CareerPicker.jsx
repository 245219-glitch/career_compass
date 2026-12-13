import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Chip } from './ui';

// Pick a career from the catalog or type ANY career or domain (the AI handles the rest). onPick(name) is called with the choice.
function CareerPicker({ value, onPick, placeholder = 'Type any career or domain, e.g. Cyber Security' }) {
  const { careers } = useApp();
  const [text, setText] = useState(value || '');
  useEffect(() => { setText(value || ''); }, [value]);

  const catalogName = (t) => (careers.find((c) => c.name.toLowerCase() === t.toLowerCase()) || { name: t }).name;
  const change = (e) => {
    const t = e.target.value; setText(t);
    if (careers.some((c) => c.name === t)) onPick(t); // picked from the suggestion list
  };
  const submit = (e) => { e.preventDefault(); const t = text.trim(); if (t.length >= 2) onPick(catalogName(t)); };

  return (
    <div>
      <form className="row" onSubmit={submit}>
        <input list="career-options" value={text} onChange={change} placeholder={placeholder} aria-label="Career or domain" maxLength={60} />
        <datalist id="career-options">{careers.map((c) => <option key={c.name} value={c.name} />)}</datalist>
        <button className="btn" type="submit">Show</button>
      </form>
      <div className="chips">{careers.map((c) => <Chip key={c.name} active={value === c.name} onClick={() => onPick(c.name)}>{c.icon} {c.name}</Chip>)}</div>
    </div>
  );
}

export default CareerPicker;