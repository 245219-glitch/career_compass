import { useCallback, useEffect, useRef, useState } from 'react';
import { aiSkills } from '../services/aiService.js';

// Runs an AI request whenever `key` changes (key = null means "nothing selected yet"). An old answer that arrives
// after a newer request was started is ignored. reload() asks the AI again and skips the saved answer.
export function useAiRequest(key, fetcher) {
  const [state, setState] = useState({ data: null, loading: false, error: '' });
  const seq = useRef(0), latest = useRef(fetcher);
  latest.current = fetcher;

  const run = useCallback(async (refresh) => {
    const id = ++seq.current;
    setState((s) => ({ data: refresh ? s.data : null, loading: true, error: '' }));
    try { const data = await latest.current(refresh); if (id === seq.current) setState({ data, loading: false, error: '' }); }
    catch (e) { if (id === seq.current) setState({ data: null, loading: false, error: e.message }); }
  }, []);
  useEffect(() => {
    if (key) run(false);
    else { seq.current++; setState({ data: null, loading: false, error: '' }); }
  }, [key, run]);

  return { ...state, reload: () => run(true) };
}

// The skills needed for any career or domain, written by the AI. If the AI is not available and the career exists in
// the admin-managed catalog, the catalog skills are used so the page still works (source = 'catalog').
export function useCareerSkills(career, catalogCareer) {
  const ai = useAiRequest(career ? 'skills|' + career : null, (refresh) => aiSkills(career, refresh));
  const fallback = catalogCareer ? catalogCareer.skills.map((name) => ({ name, level: 'important', why: '' })) : [];
  const useFallback = !ai.data && ai.error && fallback.length > 0;
  return { ...ai, skills: ai.data ? ai.data.skills : useFallback ? fallback : [], source: ai.data ? 'ai' : useFallback ? 'catalog' : 'none' };
}