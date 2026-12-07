import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../utils/api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// status: loading | out | in | offline
export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);
  const [devLink, setDevLink] = useState('');

  const check = useCallback(async () => {
    setStatus('loading');
    try { const r = await api('/api/auth/me'); setUser(r.user); setStatus('in'); }
    catch (e) { setUser(null); setStatus(e.status === 0 ? 'offline' : 'out'); }
  }, []);
  useEffect(() => { check(); }, [check]);

  const value = useMemo(() => ({
    status, user, retry: check, devLink, setDevLink,
    login: async (email, password, remember) => { const r = await api('/api/auth/login', { method: 'POST', body: { email, password, remember } }); setUser(r.user); setStatus('in'); },
    signup: async (name, email, password) => { const r = await api('/api/auth/signup', { method: 'POST', body: { name, email, password } }); setUser(r.user); setDevLink(r.devLink || ''); setStatus('in'); },
    logout: async () => { try { await api('/api/auth/logout', { method: 'POST' }); } finally { setUser(null); setStatus('out'); } },
    patchUser: (p) => setUser((u) => ({ ...u, ...p })),
  }), [status, user, check, devLink]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
