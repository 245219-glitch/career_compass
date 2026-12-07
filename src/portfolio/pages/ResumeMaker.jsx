import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import ScaledFrame from '../components/ScaledFrame.jsx';
import ResumeSheet, { resumeTemplates, bullets } from '../components/ResumeSheet.jsx';
import { Field, ListEditor } from '../components/FormBits.jsx';
import icons from '../data/icons.jsx';
import { useApp } from '../context/AppContext.jsx';
import { readImage } from '../utils/folio.js';
import { downloadResumeHtml, printResume } from '../utils/resumeExport.jsx';

const tabs = [['template', 'Template'], ['summary', 'Summary'], ['experience', 'Experience'], ['education', 'Education'], ['skills', 'Skills'], ['projects', 'Projects'], ['extras', 'More'], ['style', 'Style'], ['export', 'Export']];
const swatches = ['#B8693A', '#2F63D8', '#2E8B67', '#C2415D', '#6D4AD8', '#D98A1F', '#1F2937', '#0E7490'];
const sectionLabels = { summary: 'Profile summary', experience: 'Experience', education: 'Education', skills: 'Skills', projects: 'Projects', certifications: 'Certifications', achievements: 'Achievements', languages: 'Languages' };

function checks(profile, r, projects) {
  const sel = projects.filter((p) => r.projectIds.includes(p.id));
  const words = [r.summary, ...r.experience.map((e) => e.details), ...sel.map((p) => p.description)].join(' ').split(/\s+/).filter(Boolean).length;
  return [
    ['Summary is 40 to 350 characters', r.summary.trim().length >= 40 && r.summary.trim().length <= 350],
    ['Email and phone number are filled in', !!profile.email && !!profile.phone],
    ['At least one job or two projects', r.experience.filter((e) => e.role.trim()).length >= 1 || sel.length >= 2],
    ['Every job has bullet points describing results', r.experience.filter((e) => e.role.trim()).every((e) => bullets(e.details).length >= 2) && r.experience.length > 0],
    ['At least two skill groups', r.skillGroups.filter((g) => g.items.trim()).length >= 2],
    ['Education is listed', r.education.some((e) => e.degree.trim())],
    ['Short enough for one page (about 550 words or fewer)', words <= 550],
    ['GitHub or LinkedIn link is on your profile', /^https?:\/\//.test(profile.github) || /^https?:\/\//.test(profile.linkedin)],
  ];
}

function ResumeMaker() {
  const { state, patchResume, patchProfile, toast } = useApp();
  const [params, setParams] = useSearchParams();
  const tab = tabs.some((t) => t[0] === params.get('tab')) ? params.get('tab') : 'template';
  const r = state.resume, p = state.profile, pf = state.portfolio;
  const go = (t) => setParams({ tab: t });
  const list = useMemo(() => checks(p, r, state.projects), [p, r, state.projects]);
  const score = Math.round((list.filter((x) => x[1]).length / list.length) * 100);
  const sel = state.projects.filter((x) => r.projectIds.includes(x.id));

  const fillFromPortfolio = () => {
    const groups = {};
    pf.skills.filter((s) => s.name.trim()).forEach((s) => { const k = s.category.trim() || 'Skills'; (groups[k] = groups[k] || []).push(s.name); });
    patchResume({
      education: pf.education.map((e) => ({ ...e })), experience: pf.experience.map((e) => ({ ...e })),
      certifications: pf.certifications.map((c) => ({ ...c })), achievements: pf.achievements.map((a) => ({ ...a })),
      skillGroups: Object.entries(groups).map(([title, items]) => ({ title, items: items.join(', ') })), projectIds: [...pf.projectIds],
      summary: r.summary.trim() ? r.summary : p.bio, photo: r.photo || pf.photo,
    });
    toast('Filled from your portfolio data');
  };
  const onPhoto = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { toast('Please choose an image file', 'bad'); return; }
    try { patchResume({ photo: await readImage(f), showPhoto: true }); toast('Photo added'); } catch (err) { toast(err.message, 'bad'); }
    e.target.value = '';
  };
  const useAvatar = async () => {
    try {
      const res = await fetch('/api/me/avatar'); if (!res.ok) throw new Error('You have not uploaded a profile picture yet (Settings).');
      patchResume({ photo: await readImage(await res.blob()), showPhoto: true }); toast('Profile picture added');
    } catch (err) { toast(err.message, 'bad'); }
  };

  const panel = {
    template: (<>
      <h3>Choose a template</h3>
      <div className="tpl-grid">{resumeTemplates.map(([id, name, desc]) => (
        <button key={id} type="button" className={r.template === id ? 'tpl on' : 'tpl'} onClick={() => patchResume({ template: id })}>
          <span className={`rtpl rt-${id}`}><i></i><i></i><i></i><i></i></span><b>{name}</b><small>{desc}</small></button>))}</div>
      <div className="card-actions left"><button type="button" className="btn-ghost small" onClick={fillFromPortfolio}>{icons.refresh} Fill from my portfolio data</button></div>
      <p className="footnote">Copies your portfolio's education, experience, certifications, achievements, skills and projects into the resume.</p>
    </>),
    summary: (<>
      <h3>Contact and summary</h3>
      <div className="form-grid">
        <Field label="Full name"><input value={p.name} onChange={(e) => patchProfile({ name: e.target.value })} /></Field>
        <Field label="Headline"><input value={p.headline} onChange={(e) => patchProfile({ headline: e.target.value })} /></Field>
        <Field label="Email"><input type="email" value={p.email} onChange={(e) => patchProfile({ email: e.target.value })} /></Field>
        <Field label="Phone"><input value={p.phone} onChange={(e) => patchProfile({ phone: e.target.value })} /></Field>
        <Field label="Location"><input value={p.location} onChange={(e) => patchProfile({ location: e.target.value })} /></Field>
        <Field label="GitHub / LinkedIn"><input value={p.linkedin || p.github} placeholder="Set on the Links tab of Portfolio Builder" readOnly /></Field>
      </div>
      <Field label="Profile summary" hint={`${r.summary.length} characters. 2 to 4 sentences: who you are, what you do best, what you want next.`}><textarea rows="5" value={r.summary} onChange={(e) => patchResume({ summary: e.target.value })} /></Field>
      <p className="muted">Name, headline and contact details are shared with your portfolio and profile.</p>
    </>),
    experience: (<><h3>Experience</h3>
      <ListEditor items={r.experience} onChange={(v) => patchResume({ experience: v })} addLabel="Add experience" blank={{ role: '', company: '', period: '', details: '' }}
        fields={[{ key: 'role', label: 'Role', ph: 'Frontend Intern' }, { key: 'company', label: 'Company', ph: 'Company name' }, { key: 'period', label: 'Period', ph: 'Jun - Aug 2026' }, { key: 'details', label: 'Bullet points (one per line)', ph: 'Built a React dashboard used by 20 teammates\nCut page load time by 30%', area: true, rows: 4 }]} />
      <p className="footnote">Start bullets with an action word and include a result or number if you can.</p></>),
    education: (<><h3>Education</h3>
      <ListEditor items={r.education} onChange={(v) => patchResume({ education: v })} addLabel="Add education" blank={{ degree: '', institute: '', period: '', details: '' }}
        fields={[{ key: 'degree', label: 'Degree' }, { key: 'institute', label: 'Institute' }, { key: 'period', label: 'Period' }, { key: 'details', label: 'Details (optional)', area: true }]} /></>),
    skills: (<><h3>Skills</h3>
      {r.skillGroups.map((g, i) => (
        <div key={i} className="row-edit"><div className="row-fields">
          <Field label="Group"><input value={g.title} onChange={(e) => patchResume({ skillGroups: r.skillGroups.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} /></Field>
          <Field label="Skills (comma separated)"><input value={g.items} onChange={(e) => patchResume({ skillGroups: r.skillGroups.map((x, j) => (j === i ? { ...x, items: e.target.value } : x)) })} /></Field></div>
          <button type="button" className="icon-button small danger" aria-label="Remove group" onClick={() => patchResume({ skillGroups: r.skillGroups.filter((_, j) => j !== i) })}>{icons.trash}</button></div>))}
      <button type="button" className="btn-ghost small" onClick={() => patchResume({ skillGroups: [...r.skillGroups, { title: '', items: '' }] })}>{icons.plus} Add skill group</button>
      <h3 className="spaced">Languages</h3>
      <ListEditor items={r.languages} onChange={(v) => patchResume({ languages: v })} addLabel="Add language" blank={{ name: '', level: '' }} fields={[{ key: 'name', label: 'Language' }, { key: 'level', label: 'Level', ph: 'Fluent' }]} /></>),
    projects: (<><h3>Projects to include</h3>
      <p className="muted">Projects come from your <Link to="/projects">Projects</Link> page. Pick two to four of your best.</p>
      {state.projects.map((x) => (
        <label key={x.id} className="check-row"><input type="checkbox" checked={r.projectIds.includes(x.id)} onChange={(e) => patchResume({ projectIds: e.target.checked ? [...r.projectIds, x.id] : r.projectIds.filter((i) => i !== x.id) })} />
          <span><b>{x.name}</b><small>{x.tech.join(', ') || 'no technologies listed'}</small></span></label>))}</>),
    extras: (<><h3>Certifications</h3>
      <ListEditor items={r.certifications} onChange={(v) => patchResume({ certifications: v })} addLabel="Add certification" blank={{ name: '', issuer: '', year: '', link: '' }} fields={[{ key: 'name', label: 'Name' }, { key: 'issuer', label: 'Issuer' }, { key: 'year', label: 'Year' }]} />
      <h3 className="spaced">Achievements</h3>
      <ListEditor items={r.achievements} onChange={(v) => patchResume({ achievements: v })} addLabel="Add achievement" blank={{ title: '', details: '' }} fields={[{ key: 'title', label: 'Title' }, { key: 'details', label: 'Details', area: true }]} /></>),
    style: (<><h3>Look and sections</h3>
      <Field label="Accent color"><div className="swatch-row">{swatches.map((c) => <button key={c} type="button" aria-label={`Accent ${c}`} className={r.accent === c ? 'sw on' : 'sw'} style={{ background: c }} onClick={() => patchResume({ accent: c })}></button>)}<input type="color" value={r.accent} onChange={(e) => patchResume({ accent: e.target.value })} aria-label="Custom accent color" /></div></Field>
      <Field label="Font"><div className="chips">{[['sans', 'Sans-serif'], ['serif', 'Serif'], ['mono', 'Monospace']].map(([k, l]) => <button key={k} type="button" className={r.font === k ? 'chip on' : 'chip'} onClick={() => patchResume({ font: k })}>{l}</button>)}</div></Field>
      <Field label="Photo">
        <label className="check-row slim"><input type="checkbox" checked={r.showPhoto} onChange={(e) => patchResume({ showPhoto: e.target.checked })} /> Show photo (templates without a photo spot ignore this)</label>
        <div className="card-actions left"><input type="file" accept="image/*" onChange={onPhoto} aria-label="Upload resume photo" /><button type="button" className="btn-ghost small" onClick={useAvatar}>Use my profile picture</button>{r.photo && <button type="button" className="btn-ghost small" onClick={() => patchResume({ photo: '' })}>Remove photo</button>}</div></Field>
      <p className="label">Sections to show</p>
      <div className="chips">{Object.entries(sectionLabels).map(([k, l]) => <button key={k} type="button" className={r.sections[k] ? 'chip on' : 'chip'} aria-pressed={!!r.sections[k]} onClick={() => patchResume({ sections: { ...r.sections, [k]: !r.sections[k] } })}>{l}</button>)}</div></>),
    export: (<><h3>Export and check</h3>
      <div className="card-actions left"><button type="button" className="btn-primary" onClick={() => printResume(p, r, state.projects)}>{icons.print} Download PDF</button>
        <button type="button" className="btn-ghost" onClick={() => { downloadResumeHtml(p, r, state.projects); toast('Resume downloaded as an HTML file'); }}>{icons.download} Download HTML</button></div>
      <p className="footnote">Download PDF opens your browser's print window. Choose "Save as PDF", paper size A4, and turn margins off (or None).</p>
      <h4 className="sub">Resume check: {score}%</h4>
      <ul className="checklist inline">{list.map(([t, ok]) => <li key={t} className={ok ? 'ok' : 'no'}><span className="ck">{ok ? icons.check : icons.x}</span><span>{t}</span></li>)}</ul></>),
  }[tab];

  return (
    <>
      <PageHeader title="Resume Maker" subtitle="Turn your profile, skills and projects into a clean A4 resume. Pick a template and see it update live.">
        <button type="button" className="btn-ghost" onClick={() => { downloadResumeHtml(p, r, state.projects); toast('Resume downloaded as an HTML file'); }}>{icons.download} HTML</button>
        <button type="button" className="btn-primary" onClick={() => printResume(p, r, state.projects)}>{icons.print} Download PDF</button>
      </PageHeader>
      <div className="builder">
        <section className="card builder-form">
          <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'tab on' : 'tab'} onClick={() => go(k)}>{l}</button>)}</div>
          <div className="tab-panel">{panel}</div>
        </section>
        <section className="card builder-preview">
          <div className="card-head"><h3>Live preview</h3><span className="badge badge-todo">{resumeTemplates.find((t) => t[0] === r.template)[1]}</span></div>
          <div className="preview-box"><ScaledFrame width={794} height={1123}><ResumeSheet profile={p} resume={r} projects={state.projects} /></ScaledFrame></div>
          <p className="footnote">A4 preview. If your content is longer than one page it continues on a second page when exported.</p>
        </section>
      </div>
    </>
  );
}

export default ResumeMaker;
