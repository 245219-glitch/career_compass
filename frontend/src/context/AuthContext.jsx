import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loginRequest, signupRequest, logoutRequest, currentUser } from '../services/authService.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// status: loading | out | in | offline
export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);
  const [devLink, setDevLink] = useState('');

  const check = useCallback(async () => {
    setStatus('loading');
    try { const r = await currentUser(); setUser(r.user); setStatus('in'); }
    catch (e) { setUser(null); setStatus(e.status === 0 ? 'offline' : 'out'); }
  }, []);
  useEffect(() => { check(); }, [check]);

  const value = useMemo(() => ({
    status, user, retry: check, devLink, setDevLink,
    login: async (email, password, remember, portal) => { const r = await loginRequest(email, password, remember, portal); setUser(r.user); setStatus('in'); },
    signup: async (name, email, password) => { const r = await signupRequest(name, email, password); setUser(r.user); setDevLink(r.devLink || ''); setStatus('in'); },
    logout: async () => { try { await logoutRequest(); } finally { setUser(null); setStatus('out'); } },
    patchUser: (p) => setUser((u) => ({ ...u, ...p })),
  }), [status, user, check, devLink]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
