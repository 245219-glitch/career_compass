import { useEffect, useRef, useState } from 'react';
import icons from '../data/icons.jsx';
import { themes, defaultTheme, getTheme } from '../data/themes.js';
import { applySettings, UI_KEY } from '../utils/theme.js';

// SkillPath's theme picker (same dark/light groups and popover), driven by the saved UI settings in localStorage.
function ThemePicker() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || defaultTheme);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const pick = (id) => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch (e) { /* ignore */ }
    applySettings({ ...s, theme: id }); setTheme(id);
  };
  const group = (mode, title) => (
    <div className="theme-group">
      <p>{title}</p>
      <div className="theme-grid">
        {themes.filter((t) => t.mode === mode).map((t) => (
          <button key={t.id} type="button" className={theme === t.id ? 'theme-chip on' : 'theme-chip'} onClick={() => pick(t.id)} title={t.name}>
            <span className="theme-dot" style={{ background: `linear-gradient(135deg, ${t.colors[0]} 50%, ${t.colors[1]} 50%)` }}></span>
            <span>{t.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div className="popwrap" ref={ref}>
      <button type="button" className="icon-button" aria-label="Change theme" aria-expanded={open} onClick={() => setOpen(!open)}>{icons.palette}</button>
      {open && (
        <div className="popover theme-pop">
          {group('dark', 'Dark themes')}
          {group('light', 'Light themes')}
          <button type="button" className="btn-ghost full" onClick={() => pick(defaultTheme)}>Reset to {getTheme(defaultTheme).name}</button>
        </div>
      )}
    </div>
  );
}

export default ThemePicker;
