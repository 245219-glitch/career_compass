// Client for Folio Studio (portfolio maker). It runs inside the SkillPath server, so every call is same-origin.

export const folioTemplates = [
  ['sketch', 'Sketchbook'], ['minimal', 'Minimal Outline'], ['editorial', 'Editorial Hello'], ['gradient', 'Aurora Gradient'], ['noir', 'Noir Red'],
  ['cdoors', 'Sketch Doors'], ['caurora', 'Aurora Glow'], ['ceditorial', 'Editorial Bold'], ['cminimal', 'Minimal Sidebar'],
];

function dataUrlToBlob(url) {
  const [head, body] = url.split(',');
  const mime = (head.match(/:(.*?);/) || [])[1] || 'image/jpeg';
  const bin = atob(body), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

// Map SkillPath data to the Folio Studio schema.
export function toFolioPayload(state) {
  const p = state.profile, pf = state.portfolio;
  const projects = state.projects.filter((x) => pf.projectIds.includes(x.id)).map((x) => ({
    title: x.name, description: x.description, tech: x.tech.join(', '), link: x.live || x.github || '',
  }));
  const posts = [
    ...pf.certifications.map((c) => ({ title: 'Certification: ' + c.name, content: [c.issuer, c.year].filter(Boolean).join(' · '), link: c.link || '' })),
    ...pf.achievements.map((a) => ({ title: 'Achievement: ' + a.title, content: a.details || '', link: '' })),
  ];
  return {
    p: { name: p.name, title: p.headline, tagline: p.tagline, about: p.bio, email: p.email, phone: p.phone, location: p.location, github: p.github, linkedin: p.linkedin, template: pf.folioTemplate },
    skills: pf.skills.filter((s) => s.name.trim()).map((s) => ({ name: s.name, level: s.level, category: s.category })),
    education: pf.education.filter((e) => e.degree.trim() || e.institute.trim()),
    experience: pf.experience.filter((e) => e.role.trim() || e.company.trim()),
    projects, posts,
  };
}

async function readJson(res) { return res.json().catch(() => ({})); }
const fail = (j, res) => new Error((j.errors || [`Request failed (HTTP ${res.status})`]).join('\n'));

export async function ping() {
  const res = await fetch('/api/portfolios');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

export const publicUrl = (slug) => `${window.location.origin}/p/${slug}`;
// Folio keeps the owner token in localStorage; setting it lets the embedded studio open in owner mode.
export const rememberToken = (slug, token) => { try { localStorage.setItem('folio-token:' + slug, token); } catch (e) { /* ignore */ } };

export async function publish(state, pin) {
  const fd = new FormData();
  fd.append('data', JSON.stringify(toFolioPayload(state)));
  fd.append('pin', pin);
  if (state.portfolio.photo) fd.append('image', dataUrlToBlob(state.portfolio.photo), 'photo.jpg');
  const res = await fetch('/api/portfolios', { method: 'POST', body: fd });
  const j = await readJson(res);
  if (!res.ok) throw fail(j, res);
  rememberToken(j.slug, j.token);
  return { slug: j.slug, token: j.token, url: publicUrl(j.slug) };
}

export async function updatePublished(state) {
  const pub = state.portfolio.published;
  const fd = new FormData();
  fd.append('data', JSON.stringify(toFolioPayload(state)));
  if (state.portfolio.photo) fd.append('image', dataUrlToBlob(state.portfolio.photo), 'photo.jpg');
  const auth = { Authorization: 'Bearer ' + pub.token };
  const res = await fetch(`/api/p/${pub.slug}`, { method: 'PUT', body: fd, headers: auth });
  const j = await readJson(res);
  if (!res.ok) throw fail(j, res);
  await fetch(`/api/p/${pub.slug}/template`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...auth }, body: JSON.stringify({ template: state.portfolio.folioTemplate }) });
  return true;
}

export async function login(slug, pin) {
  const res = await fetch(`/api/p/${slug}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) });
  const j = await readJson(res);
  if (!res.ok) throw fail(j, res);
  rememberToken(slug, j.token);
  return j.token;
}

export async function exists(slug) {
  const res = await fetch(`/api/p/${slug}?v=1`);
  return res.ok;
}

// Resize a chosen photo to a small JPEG data URL (keeps localStorage small).
export function readImage(file, max = 420) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Could not read the file'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a valid image'));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
