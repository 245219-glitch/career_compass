// AI review of a CV (ATS score, strengths, fixes, missing keywords, rewrites). Uses the shared Groq helpers in aiService.js.
const crypto = require('crypto');
const { askJson, cached, str, list, num, fail } = require('./aiService');

const SECTIONS = ['Contact', 'Summary', 'Experience', 'Projects', 'Education', 'Skills', 'Format', 'Other'];
const PRIORITIES = ['high', 'medium', 'low'];

// The CV text comes from the user: limit its size and send it to the model only as data.
function cleanCv(v) {
  const text = String(v == null ? '' : v).replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').trim();
  if (text.length < 150) throw fail(400, 'Paste more of your CV: at least a few lines (150 characters).');
  if (text.length > 12000) throw fail(400, 'The CV text is too long (maximum 12,000 characters).');
  return text;
}

const analyze = (text, career, refresh) => cached(`cv|${career.toLowerCase()}|${crypto.createHash('sha1').update(text).digest('hex')}`, refresh, async () => {
  const r = await askJson('TASK:cv. Review the CV in DATA.cv like a strict recruiter and an ATS (applicant tracking system) expert, for the role in DATA.targetRole (if it is empty, review it as a general fresh-graduate CV). Return {"score": integer 0-100, "verdict": string (max 25 words), "summary": string (max 50 words), "strengths": [3 to 5 short strings], "improvements": [{"section": "Contact" | "Summary" | "Experience" | "Projects" | "Education" | "Skills" | "Format" | "Other", "issue": string (max 20 words), "fix": string (max 30 words), "priority": "high" | "medium" | "low"}] (4 to 8 items, most important first), "missingKeywords": [up to 10 skills or keywords the target role needs that the CV does not mention], "rewrites": [{"before": string (copied exactly from the CV, max 160 characters), "after": string (a stronger version)}] (up to 3), "suggestedSummary": string (a 2 to 3 sentence professional summary)}. Use only facts that are in the CV: never invent employers, degrees, dates or numbers.', { targetRole: career, cv: text }, 3500);
  const improvements = (Array.isArray(r.improvements) ? r.improvements : []).map((x) => ({ section: SECTIONS.includes(x.section) ? x.section : 'Other', issue: str(x.issue, 160), fix: str(x.fix, 240), priority: PRIORITIES.includes(x.priority) ? x.priority : 'medium' })).filter((x) => x.issue && x.fix).slice(0, 8);
  const strengths = list(r.strengths, 5, 160);
  if (!improvements.length && !strengths.length) throw fail(502, 'The AI answer had an unexpected shape. Please try again.');
  return {
    target: career, score: num(r.score, 0, 100, 50), verdict: str(r.verdict, 200), summary: str(r.summary, 400), strengths, improvements,
    missingKeywords: list(r.missingKeywords, 10, 40),
    rewrites: (Array.isArray(r.rewrites) ? r.rewrites : []).map((x) => ({ before: str(x.before, 200), after: str(x.after, 300) })).filter((x) => x.before && x.after).slice(0, 3),
    suggestedSummary: str(r.suggestedSummary, 500),
  };
});

module.exports = { cleanCv, analyze };
