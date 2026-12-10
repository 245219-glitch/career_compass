// The portfolio website rendered from SkillPath data. Three different layouts:
// Minimal (clean), Developer (code-focused) and Creative (bold gradients).
const FONTS = {
  sans: 'Inter, ui-sans-serif, system-ui, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
};
const isUrl = (v) => /^https?:\/\/\S+$/i.test(String(v || '').trim());
const A = ({ href, children, className }) => (isUrl(href) ? <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <span className={className}>{children}</span>);
const initials = (n) => n.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

function Parts({ profile, portfolio, projects }) {
  const skills = portfolio.skills.filter((s) => s.name.trim());
  return {
    skills, projects,
    links: (
      <div className="pf-links">
        {profile.email && <a href={`mailto:${profile.email}`}>Email</a>}
        {isUrl(profile.github) && <A href={profile.github}>GitHub</A>}
        {isUrl(profile.linkedin) && <A href={profile.linkedin}>LinkedIn</A>}
        {profile.phone && <span>{profile.phone}</span>}
      </div>
    ),
    extra: (
      <>
        {portfolio.education.filter((e) => e.degree).length > 0 && (
          <section className="pf-sec"><h3>Education</h3>
            {portfolio.education.filter((e) => e.degree).map((e, i) => (<div key={i} className="pf-row"><strong>{e.degree}</strong><span>{e.institute}{e.period ? ` · ${e.period}` : ''}</span>{e.details && <p>{e.details}</p>}</div>))}
          </section>
        )}
        {portfolio.experience.filter((e) => e.role).length > 0 && (
          <section className="pf-sec"><h3>Experience</h3>
            {portfolio.experience.filter((e) => e.role).map((e, i) => (<div key={i} className="pf-row"><strong>{e.role}</strong><span>{e.company}{e.period ? ` · ${e.period}` : ''}</span>{e.details && <p>{e.details}</p>}</div>))}
          </section>
        )}
        {portfolio.certifications.filter((c) => c.name).length > 0 && (
          <section className="pf-sec"><h3>Certifications</h3>
            {portfolio.certifications.filter((c) => c.name).map((c, i) => (<div key={i} className="pf-row"><strong><A href={c.link}>{c.name}</A></strong><span>{[c.issuer, c.year].filter(Boolean).join(' · ')}</span></div>))}
          </section>
        )}
        {portfolio.achievements.filter((a) => a.title).length > 0 && (
          <section className="pf-sec"><h3>Achievements</h3>
            {portfolio.achievements.filter((a) => a.title).map((a, i) => (<div key={i} className="pf-row"><strong>{a.title}</strong>{a.details && <p>{a.details}</p>}</div>))}
          </section>
        )}
      </>
    ),
  };
}

function ProjectCard({ p, cls }) {
  return (
    <article className={cls || 'pf-proj'}>
      <h4>{p.name}</h4>
      <p>{p.description}</p>
      <div className="pf-tags">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
      <div className="pf-proj-links">{isUrl(p.github) && <A href={p.github}>Code</A>}{isUrl(p.live) && <A href={p.live}>Live demo</A>}</div>
    </article>
  );
}

function PortfolioSite({ profile, portfolio, projects }) {
  const { template, mode, accent, font } = portfolio;
  const style = { '--pf-accent': accent, '--pf-font': FONTS[font] || FONTS.sans };
  const x = Parts({ profile, portfolio, projects });
  const photo = portfolio.photo ? <img className="pf-photo" src={portfolio.photo} alt={`Portrait of ${profile.name}`} /> : <div className="pf-photo pf-initials" aria-hidden="true">{initials(profile.name)}</div>;
  const wrap = (children) => <div className={`pf pf-${template} pf-${mode}`} style={style}>{children}</div>;

  if (template === 'developer') {
    const code = JSON.stringify({ name: profile.name, role: profile.headline, location: profile.location || undefined, skills: x.skills.map((s) => s.name) }, null, 2);
    return wrap(
      <>
        <nav className="pf-nav"><b>{'<'}{profile.name.split(' ')[0] || 'dev'}{' />'}</b><span>about · projects · contact</span></nav>
        <header className="pf-hero">
          <div><p className="pf-kicker">$ whoami</p><h1>{profile.name}</h1><h2>{profile.headline}</h2><p className="pf-lead">{profile.bio}</p>{x.links}</div>
          <pre className="pf-code"><code>{'const developer = '}{code}{';'}</code></pre>
        </header>
        <section className="pf-sec"><h3>{'// skills'}</h3>
          <div className="pf-bars">{x.skills.map((s) => (<div key={s.name} className="pf-bar"><span>{s.name}</span><i><b style={{ width: `${s.level}%` }}></b></i><em>{s.level}%</em></div>))}</div>
        </section>
        <section className="pf-sec"><h3>{'// projects'}</h3><div className="pf-grid">{x.projects.map((p) => <ProjectCard key={p.id} p={p} cls="pf-proj repo" />)}</div></section>
        {x.extra}
        <footer className="pf-foot">{'// '}{profile.email} · built with SkillPath</footer>
      </>
    );
  }

  if (template === 'creative') {
    return wrap(
      <>
        <header className="pf-hero">
          <div className="pf-hero-text"><p className="pf-kicker">Hello, I am</p><h1>{profile.name}</h1><h2>{profile.headline}</h2><p className="pf-lead">{profile.bio}</p>{x.links}</div>
          {photo}
        </header>
        <section className="pf-sec"><h3><span>01</span> What I work with</h3>
          <div className="pf-pills">{x.skills.map((s) => <span key={s.name} style={{ opacity: 0.55 + s.level / 230 }}>{s.name}</span>)}</div>
        </section>
        <section className="pf-sec"><h3><span>02</span> Selected work</h3><div className="pf-grid">{x.projects.map((p, i) => <ProjectCard key={p.id} p={p} cls={`pf-proj big v${i % 3}`} />)}</div></section>
        <div className="pf-sec"><h3><span>03</span> Background</h3>{x.extra}</div>
        <footer className="pf-foot">Let's talk: {profile.email}</footer>
      </>
    );
  }

  return wrap(
    <>
      <header className="pf-hero">
        {photo}<h1>{profile.name}</h1><h2>{profile.headline}</h2><p className="pf-lead">{profile.bio}</p>{x.links}
      </header>
      <section className="pf-sec"><h3>Skills</h3><div className="pf-chips">{x.skills.map((s) => <span key={s.name}>{s.name}</span>)}</div></section>
      <section className="pf-sec"><h3>Projects</h3><div className="pf-grid">{x.projects.map((p) => <ProjectCard key={p.id} p={p} />)}</div></section>
      {x.extra}
      <footer className="pf-foot">{profile.email}{profile.location ? ` · ${profile.location}` : ''}</footer>
    </>
  );
}

export default PortfolioSite;
