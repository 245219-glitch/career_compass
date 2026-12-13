import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../services/api';
import { useLiveTopic } from '../hooks/useLive';

// CCA edition: the user's data is saved in MySQL through the server (auto-saved), and the career / quiz catalog
// is read from the database, where administrators manage it. The context API is the same as the original
// (careers, questions, skills, target, quiz, github, projects, history, set), so the pages did not change.
const initial = { skills: [], target: '', quiz: {}, github: null, projects: [], history: [], maker: null };
const Ctx = createContext(null);

export function AppProvider({ children }) {
  const { user } = useAuth();
  const [state, setState] = useState(null), [catalog, setCatalog] = useState(null), [loadError, setLoadError] = useState('');
  const [saveStatus, setSaveStatus] = useState('saved'); // saved | saving | error
  const stateRef = useRef(null), dirty = useRef(false), timer = useRef(null);
  stateRef.current = state;

  const refreshCatalog = useCallback(async () => setCatalog(await api('/api/cc/catalog')), []);
  useLiveTopic(['catalog'], () => { refreshCatalog().catch(() => {}); }); // an administrator changed careers or quiz questions: show it now
  const load = useCallback(async () => {
    setLoadError('');
    try {
      const [cat, saved] = await Promise.all([api('/api/cc/catalog'), api('/api/cc/state').catch((e) => (e.status === 404 ? { state: {} } : Promise.reject(e)))]);
      setCatalog(cat); setState({ ...initial, ...saved.state });
    } catch (e) { setLoadError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (!dirty.current || !stateRef.current) return;
    setSaveStatus('saving'); const sent = stateRef.current;
    try { await api('/api/cc/state', { method: 'PUT', body: { state: sent } }); if (stateRef.current === sent) { dirty.current = false; setSaveStatus('saved'); } }
    catch (e) { setSaveStatus('error'); }
  }, []);
  useEffect(() => {
    if (!state || !dirty.current) return undefined;
    setSaveStatus('saving'); clearTimeout(timer.current); timer.current = setTimeout(save, 800);
    return () => clearTimeout(timer.current);
  }, [state, save]);
  useEffect(() => {
    const flush = () => { if (dirty.current && stateRef.current) fetch('/api/cc/state', { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json', 'X-CareerCompass': '1' }, body: JSON.stringify({ state: stateRef.current }) }); };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  // set({ key: value }) or set(prev => ({ key: value })). careers / questions live in the catalog, not in the user's data.
  const set = useCallback((patch) => { dirty.current = true; setState((p) => ({ ...p, ...(typeof patch === 'function' ? patch(p) : patch) })); }, []);
  const value = useMemo(() => (state && catalog ? { ...state, careers: catalog.careers, questions: catalog.questions, user, set, saveStatus, refreshCatalog } : null), [state, catalog, user, set, saveStatus, refreshCatalog]);

  if (loadError) return (<div className="login-wrap"><div className="card login-card"><h3>Could not load your data</h3><p className="muted">{loadError}</p><button type="button" className="btn-primary" onClick={load}>Try again</button></div></div>);
  if (!value) return <div className="boot"><span className="spinner"></span><p>Loading your workspace...</p></div>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);