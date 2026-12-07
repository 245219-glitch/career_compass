import { defaultTheme, themes } from '../data/themes.js';

export const UI_KEY = 'careercompass-ui';

// Sets data attributes on <html>; CSS variables in themes.css do the rest. Cappuccino is the default.
export function applySettings(s) {
  const el = document.documentElement;
  const id = themes.some((t) => t.id === s.theme) ? s.theme : defaultTheme;
  el.setAttribute('data-theme', id);
  el.setAttribute('data-font', s.fontSize || 'medium');
  el.setAttribute('data-density', s.density || 'comfortable');
  el.setAttribute('data-motion', s.reduceMotion ? 'reduced' : 'normal');
  try { localStorage.setItem(UI_KEY, JSON.stringify({ theme: id, fontSize: s.fontSize, density: s.density, reduceMotion: s.reduceMotion })); } catch (e) { /* ignore */ }
}

// Runs before React renders (and on the login page) so the saved look shows without a flash.
export function applySavedSettings() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch (e) { /* ignore */ }
  applySettings(s);
  return s;
}
