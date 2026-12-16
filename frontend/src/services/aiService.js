// AI calls (the Groq API is used by the backend; the key never reaches the browser).
// Pass refresh = true to skip the saved answer and ask the AI again.
import { api } from './api.js';

const ask = (path, body, refresh) => api('/api/ai/' + path, { method: 'POST', body: { ...body, refresh: !!refresh } });

export const aiStatus = () => api('/api/ai/status');
export const aiSkills = (career, refresh) => ask('skills', { career }, refresh);
export const aiMarket = (career, refresh) => ask('market', { career }, refresh);
export const aiMarketOverview = (careers, refresh) => ask('market-overview', { careers }, refresh);
export const aiRoadmap = (career, have, months, refresh) => ask('roadmap', { career, have, months }, refresh);
export const aiCv = (cv, career, refresh) => ask('cv', { cv, career }, refresh);
