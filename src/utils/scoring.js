const norm = (s) => s.toLowerCase();

/** Cosine similarity between the user's skill set and a career's required skills (binary vectors). */
export function matchCareer(userSkills, career) {
  const user = new Set(userSkills.map(norm));
  const have = career.skills.filter((s) => user.has(norm(s)));
  const missing = career.skills.filter((s) => !user.has(norm(s)));
  const cosine = user.size ? have.length / Math.sqrt(user.size * career.skills.length) : 0;
  return { career, have, missing, pct: Math.round(Math.min(1, cosine) * 100) };
}

export const rankCareers = (skills, careers) =>
  careers.map((c) => matchCareer(skills, c)).sort((a, b) => b.pct - a.pct);

/** Career Readiness Score (0-100): skills 50, quizzes 20, GitHub 15, projects 15. */
export function readinessScore({ skills, target, careers, quiz, github, projects }) {
  const career = careers.find((c) => c.name === target);
  if (!career) return 0;
  const skillPart = matchCareer(skills, career).have.length / career.skills.length;
  const scores = Object.values(quiz);
  const quizPart = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const gitPart = github ? Math.min(1, github.repos / 10) : 0;
  const projPart = Math.min(1, projects.length / 3);
  return Math.round(skillPart * 50 + quizPart * 20 + gitPart * 15 + projPart * 15);
}

/** Finds known skills mentioned in free text (CV, LinkedIn paste, README...). */
export function extractSkills(text, all) {
  const t = text.toLowerCase();
  return all.filter((s) => {
    const esc = s.toLowerCase().replace(/[.+#*?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`).test(t);
  });
}

export const toggle = (list, item) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
