// AI endpoints for logged-in users. All validation happens here; the Groq call lives in services/aiService.js.
const env = require('../config/env');
const ai = require('../services/aiService');
const cvService = require('../services/cvService');
const { bad } = require('../utils/response');

// Turns errors from the AI service (they carry an HTTP status) into the normal error response.
const guard = (fn) => async (req, res) => {
  try { res.json(await fn(req)); } catch (e) { if (e.status) return bad(res, e.message, e.status); throw e; }
};
const names = (v, max, each) => [...new Set((Array.isArray(v) ? v : []).map((x) => String(x).trim().slice(0, each)).filter(Boolean))].slice(0, max);

exports.status = (req, res) => res.json({ enabled: !!env.groq.apiKey, model: env.groq.model });
exports.skills = guard((req) => ai.skills(ai.cleanCareer(req.body.career), !!req.body.refresh));
exports.market = guard((req) => ai.market(ai.cleanCareer(req.body.career), !!req.body.refresh));
exports.marketOverview = guard((req) => {
  const careers = names(req.body.careers, 30, 80);
  if (!careers.length) throw ai.fail(400, 'Send the list of careers to compare.');
  return ai.marketOverview(careers, !!req.body.refresh);
});
exports.roadmap = guard((req) => {
  const months = Math.min(12, Math.max(1, Math.round(Number(req.body.months)) || 3));
  return ai.roadmap(ai.cleanCareer(req.body.career), names(req.body.have, 40, 40), months, !!req.body.refresh);
});
exports.cv = guard((req) => cvService.analyze(cvService.cleanCv(req.body.cv), req.body.career ? ai.cleanCareer(req.body.career) : '', !!req.body.refresh));
