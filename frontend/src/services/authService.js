// Account calls. `portal` is 'student' or 'admin' and decides which kind of account may log in.
import { api } from './api.js';

export const loginRequest = (email, password, remember, portal) => api('/api/auth/login', { method: 'POST', body: { email, password, remember, portal } });
export const signupRequest = (name, email, password) => api('/api/auth/signup', { method: 'POST', body: { name, email, password } });
export const logoutRequest = () => api('/api/auth/logout', { method: 'POST' });
export const currentUser = () => api('/api/auth/me');
export const forgotPassword = (email) => api('/api/auth/forgot', { method: 'POST', body: { email } });
export const getProviders = () => api('/api/auth/providers');
