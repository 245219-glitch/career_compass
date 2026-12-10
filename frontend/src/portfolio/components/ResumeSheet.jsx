// A4 resume rendered from SkillPath data. Six different layouts share the same content blocks.
const FONTS = {
  sans: 'Inter, ui-sans-serif, system-ui, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
};
const isUrl = (v) => /^https?:\/\/\S+$/i.test(String(v || '').trim());
export const bullets = (t) => String(t || '').split('\n').map((x) => x.replace(/^\s*[-\u2022*]\s*/, '').trim()).filter(Boolean);
const initials = (n) => n.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
const shortUrl = (u) => String(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
export const resumeTemplates = [
  ['sidebar', 'Modern Sidebar', 'Colored side column with photo, contact and skills.'],
  ['banner', 'Bold Banner', 'Full-width colored header, two clean columns.'],
  ['classic', 'Classic', 'Traditional single column, serif headings.'],
  ['timeline', 'Timeline', 'Vertical timeline for experience and education.'],
  ['elegant', 'Elegant', 'Centered thin name, refined and airy.'],
  ['compact', 'Compact Pro', 'Dense layout that fits a lot on one page.'],
];

function ResumeSheet({ profile, resume, projects }) {
  const { template, accent, font, showPhoto, photo, sections: sec } = resume;
  const style = { '--ra': accent, '--rf': FONTS[font] || FONTS.sans };
  const photoEl = showPhoto ? (photo ? <img className="rs-photo" src={photo} alt={`Portrait of ${profile.name}`} /> : <div className="rs-photo rs-initials" aria-hidden="true">{initials(profile.name)}</div>) : null;
  const S = (title, key, body, cls = '') => (sec[key] && body ? <section key={key} className={`rs-sec ${cls}`}><h3>{title}</h3>{body}</section> : null);
  const items = (list, f) => list.filter(f);

  const contactItems = [profile.email, profile.phone, profile.location, isUrl(profile.github) && shortUrl(profile.github), isUrl(profile.linkedin) && shortUrl(profile.linkedin)].filter(Boolean);
  const contact = <ul className="rs-contact">{contactItems.map((c) => <li key={c}>{c}</li>)}</ul>;

  const exp = items(resume.experience, (e) => e.role.trim());
  const edu = items(resume.education, (e) => e.degree.trim());
  const projs = projects.filter((p) => resume.projectIds.includes(p.id));
  const certs = items(resume.certifications, (c) => c.name.trim());
  const awards = items(resume.achievements, (a) => a.title.trim());
  const langs = items(resume.languages, (l) => l.name.trim());
  const groups = items(resume.skillGroups, (g) => g.items.trim());

  const blocks = {
    summary: S('Profile', 'summary', resume.summary.trim() ? <p>{resume.summary}</p> : null),
    experience: S('Experience', 'experience', exp.length ? exp.map((e, i) => (
      <div key={i} className="rs-item"><div className="rs-line"><b>{e.role}</b><span>{e.period}</span></div><div className="rs-sub">{e.company}</div>
        {bullets(e.details).length > 0 && <ul>{bullets(e.details).map((b, j) => <li key={j}>{b}</li>)}</ul>}</div>)) : null),
    education: S('Education', 'education', edu.length ? edu.map((e, i) => (
      <div key={i} className="rs-item"><div className="rs-line"><b>{e.degree}</b><span>{e.period}</span></div><div className="rs-sub">{e.institute}</div>{e.details && <p>{e.details}</p>}</div>)) : null),
    skills: S('Skills', 'skills', groups.length ? groups.map((g, i) => (
      <div key={i} className="rs-skill"><b>{g.title}</b><div>{g.items.split(',').map((x) => x.trim()).filter(Boolean).map((x) => <span key={x} className="rs-tag">{x}</span>)}</div></div>)) : null),
    projects: S('Projects', 'projects', projs.length ? projs.map((p) => (
      <div key={p.id} className="rs-item"><div className="rs-line"><b>{p.name}</b><span>{p.tech.join(' · ')}</span></div><p>{p.description}</p>{isUrl(p.github) && <div className="rs-sub">{shortUrl(p.github)}</div>}</div>)) : null),
    certifications: S('Certifications', 'certifications', certs.length ? certs.map((c, i) => (
      <div key={i} className="rs-item slim"><div className="rs-line"><b>{c.name}</b><span>{c.year}</span></div><div className="rs-sub">{c.issuer}</div></div>)) : null),
    achievements: S('Achievements', 'achievements', awards.length ? awards.map((a, i) => (
      <div key={i} className="rs-item slim"><b>{a.title}</b>{a.details && <p>{a.details}</p>}</div>)) : null),
    languages: S('Languages', 'languages', langs.length ? langs.map((l, i) => <div key={i} className="rs-lang"><b>{l.name}</b><span>{l.level}</span></div>) : null),
  };
  const head = (<><h1>{profile.name}</h1><h2>{profile.headline}</h2></>);
  const wrap = (children) => <div className={`rs rs-${template}`} style={style}>{children}</div>;

  if (template === 'sidebar') return wrap(<>
    <aside>{photoEl}<section className="rs-sec"><h3>Contact</h3>{contact}</section>{blocks.skills}{blocks.languages}</aside>
    <main><header>{head}</header>{blocks.summary}{blocks.experience}{blocks.education}{blocks.projects}{blocks.certifications}{blocks.achievements}</main>
  </>);
  if (template === 'banner') return wrap(<>
    <header><div>{head}{contact}</div>{photoEl}</header>
    <div className="rs-cols"><main>{blocks.summary}{blocks.experience}{blocks.projects}</main><aside>{blocks.skills}{blocks.education}{blocks.languages}{blocks.certifications}{blocks.achievements}</aside></div>
  </>);
  if (template === 'timeline') return wrap(<>
    <header><div>{head}{contact}</div>{photoEl}</header>
    {blocks.summary}{blocks.experience}{blocks.education}{blocks.projects}{blocks.skills}{blocks.certifications}{blocks.achievements}{blocks.languages}
  </>);
  if (template === 'elegant') return wrap(<>
    <header>{photoEl}{head}{contact}</header>
    <div className="rs-cols"><main>{blocks.summary}{blocks.experience}{blocks.projects}</main><aside>{blocks.skills}{blocks.education}{blocks.certifications}{blocks.languages}{blocks.achievements}</aside></div>
  </>);
  if (template === 'compact') return wrap(<>
    <header><div>{head}</div>{contact}{photoEl}</header>
    {blocks.summary}
    <div className="rs-cols"><main>{blocks.experience}{blocks.projects}{blocks.achievements}</main><aside>{blocks.skills}{blocks.education}{blocks.certifications}{blocks.languages}</aside></div>
  </>);
  return wrap(<>
    <header>{head}{contact}</header>
    {blocks.summary}{blocks.experience}{blocks.education}{blocks.projects}{blocks.skills}{blocks.certifications}{blocks.achievements}{blocks.languages}
  </>);
}

export default ResumeSheet;
