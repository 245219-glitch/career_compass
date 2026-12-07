const isUrl = (v) => /^https?:\/\/\S+$/i.test(String(v || '').trim());
const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v || '').trim());

// Quality checks for the portfolio draft. `tab` tells the builder where to fix each item.
export function checkPortfolio(state) {
  const p = state.profile, pf = state.portfolio;
  const projects = state.projects.filter((x) => pf.projectIds.includes(x.id));
  const items = [
    { id: 'name', label: 'Name and professional headline', ok: !!(p.name.trim() && p.headline.trim()), tab: 'personal', weight: 1 },
    { id: 'email', label: 'Valid contact email', ok: isEmail(p.email), tab: 'personal', weight: 1 },
    { id: 'about', label: 'About section of at least 80 characters', ok: p.bio.trim().length >= 80, tab: 'about', weight: 1 },
    { id: 'photo', label: 'Profile photo added', ok: !!pf.photo, tab: 'personal', weight: 0.5 },
    { id: 'skills', label: 'At least 5 skills listed', ok: pf.skills.filter((s) => s.name.trim()).length >= 5, tab: 'skills', weight: 1 },
    { id: 'projects', label: 'At least 3 projects selected', ok: projects.length >= 3, tab: 'projects', weight: 1.5 },
    { id: 'pdesc', label: 'Every selected project has a description of 40+ characters', ok: projects.length > 0 && projects.every((x) => x.description.trim().length >= 40), tab: 'projects', weight: 1.5, detail: projects.filter((x) => x.description.trim().length < 40).map((x) => x.name) },
    { id: 'ptech', label: 'Every selected project lists its technology stack', ok: projects.length > 0 && projects.every((x) => x.tech.length > 0), tab: 'projects', weight: 1, detail: projects.filter((x) => !x.tech.length).map((x) => x.name) },
    { id: 'pgit', label: 'Every selected project has a GitHub link', ok: projects.length > 0 && projects.every((x) => isUrl(x.github)), tab: 'projects', weight: 1.5, detail: projects.filter((x) => !isUrl(x.github)).map((x) => x.name) },
    { id: 'plive', label: 'At least one project has a live demo link', ok: projects.some((x) => isUrl(x.live)), tab: 'projects', weight: 1.5 },
    { id: 'edu', label: 'Education added', ok: pf.education.some((e) => e.degree.trim() && e.institute.trim()), tab: 'education', weight: 1 },
    { id: 'exp', label: 'Experience, certification or achievement added', ok: pf.experience.length + pf.certifications.length + pf.achievements.length > 0, tab: 'experience', weight: 1 },
    { id: 'gh', label: 'GitHub profile link', ok: isUrl(p.github), tab: 'links', weight: 1 },
    { id: 'li', label: 'LinkedIn profile link', ok: isUrl(p.linkedin), tab: 'links', weight: 1 },
    { id: 'pub', label: 'Portfolio published to Folio Studio', ok: !!pf.published, tab: 'publish', weight: 1 },
  ];
  const total = items.reduce((s, i) => s + i.weight, 0), got = items.filter((i) => i.ok).reduce((s, i) => s + i.weight, 0);
  return { items, score: Math.round((got / total) * 100), passed: items.filter((i) => i.ok).length };
}

export const validateForFolio = (state) => {
  const p = state.profile, pf = state.portfolio, e = [];
  if (!p.name.trim()) e.push('Name is required');
  if (!p.headline.trim()) e.push('Professional headline is required');
  if (!p.bio.trim()) e.push('About section is required');
  if (!isEmail(p.email)) e.push('A valid email is required');
  if (p.github && !isUrl(p.github)) e.push('GitHub link must start with http:// or https://');
  if (p.linkedin && !isUrl(p.linkedin)) e.push('LinkedIn link must start with http:// or https://');
  pf.education.forEach((x, i) => { if ((x.degree || x.institute) && !(x.degree.trim() && x.institute.trim())) e.push(`Education #${i + 1}: degree and institute are required`); });
  pf.experience.forEach((x, i) => { if ((x.role || x.company) && !(x.role.trim() && x.company.trim())) e.push(`Experience #${i + 1}: role and company are required`); });
  state.projects.filter((x) => pf.projectIds.includes(x.id)).forEach((x) => {
    if (!x.description.trim()) e.push(`Project "${x.name}": description is required`);
    if (x.github && !isUrl(x.github)) e.push(`Project "${x.name}": GitHub link must start with http(s)://`);
    if (x.live && !isUrl(x.live)) e.push(`Project "${x.name}": live link must start with http(s)://`);
  });
  return e;
};
