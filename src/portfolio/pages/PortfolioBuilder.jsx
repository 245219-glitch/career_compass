import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ScaledFrame from '../components/ScaledFrame.jsx';
import PortfolioSite from '../components/PortfolioSite.jsx';
import { Field, ListEditor } from '../components/FormBits.jsx';
import icons from '../data/icons.jsx';
import siteCss from '../styles/site.css?raw';
import { useApp } from '../context/AppContext.jsx';
import { validateForFolio } from '../utils/portfolioCheck.js';
import { publish, updatePublished, login, ping, readImage, folioTemplates, exists, publicUrl, rememberToken } from '../utils/folio.js';

const tabs = [['template', 'Template'], ['personal', 'Personal'], ['about', 'About'], ['skills', 'Skills'], ['projects', 'Projects'], ['education', 'Education'], ['experience', 'Experience'], ['extras', 'Certs and awards'], ['links', 'Links'], ['appearance', 'Appearance'], ['publish', 'Publish']];
const templates = [
  ['minimal', 'Minimal', 'Clean and professional. Centered header, simple lists, lots of white space.'],
  ['developer', 'Developer', 'Technical. Terminal-style intro, a code block, skill bars and repo-style project cards.'],
  ['creative', 'Creative', 'Bold. Large type, gradient hero, pill skills and big colorful project cards.'],
];
const swatches = ['#B8693A', '#2F63D8', '#2E8B67', '#C2415D', '#6D4AD8', '#D98A1F', '#1F2937'];

function PortfolioBuilder() {
  const { state, patchProfile, patchPortfolio, patchSettings, saveDraft, setPublished, toast } = useApp();
  const [params, setParams] = useSearchParams();
  const tab = tabs.some((t) => t[0] === params.get('tab')) ? params.get('tab') : 'template';
  const [preview, setPreview] = useState(false), [pin, setPin] = useState(''), [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState([]), [status, setStatus] = useState(''), [recSlug, setRecSlug] = useState('');
  const p = state.profile, pf = state.portfolio;
  const projects = useMemo(() => state.projects.filter((x) => pf.projectIds.includes(x.id)), [state.projects, pf.projectIds]);
  const view = params.get('view') === 'studio' ? 'studio' : 'builder';
  const go = (t) => setParams({ tab: t });
  useEffect(() => { if (pf.published) rememberToken(pf.published.slug, pf.published.token); }, [pf.published]);
  const linkCreated = () => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('folio-token:'));
    if (!keys.length) { toast('No portfolio created in the studio yet', 'bad'); return; }
    const k = keys.find((x) => !pf.published || x !== 'folio-token:' + pf.published.slug) || keys[keys.length - 1], slug = k.slice('folio-token:'.length);
    setPublished({ slug, token: localStorage.getItem(k), url: publicUrl(slug), at: new Date().toISOString() }); toast(`Linked /p/${slug} to your account`);
  };

  const importSkills = () => {
    const list = Object.entries(state.skills).filter(([, l]) => l > 0).map(([name, l]) => ({ name, level: l * 25, category: 'General' }));
    patchPortfolio({ skills: list }); toast(`Imported ${list.length} skills from your skill levels`);
  };
  const onPhoto = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (!/^image\//.test(file.type)) { toast('Please choose an image file', 'bad'); return; }
    try { patchPortfolio({ photo: await readImage(file) }); toast('Photo added'); } catch (err) { toast(err.message, 'bad'); }
    e.target.value = '';
  };
  const downloadHtml = () => {
    const body = renderToStaticMarkup(<PortfolioSite profile={p} portfolio={pf} projects={projects} />);
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${p.name.replace(/</g, '')} - Portfolio</title><style>${siteCss}</style></head><body>${body}</body></html>`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    a.download = `${(p.name || 'portfolio').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-portfolio.html`; a.click();
    URL.revokeObjectURL(a.href); toast('Portfolio downloaded as an HTML file');
  };
  const checkServer = async () => {
    setStatus('Checking...');
    try { const r = await ping(); setStatus(`Connected. Folio Studio has ${r.length} recent portfolio(s).`); } catch (e) { setStatus('Cannot reach the server.'); }
  };
  const doPublish = async () => {
    const errs = validateForFolio(state);
    if (pin.trim().length < 4) errs.push('Choose an edit PIN of at least 4 characters');
    setErrors(errs); if (errs.length) return;
    setBusy(true);
    try {
      const r = await publish(state, pin.trim());
      setPublished({ slug: r.slug, token: r.token, url: r.url, at: new Date().toISOString() });
      setPin(''); toast('Portfolio published to Folio Studio');
    } catch (e) {
      setErrors([e.message.includes('Failed to fetch') ? 'Cannot reach the server. Make sure it is running (npm start).' : e.message]);
    } finally { setBusy(false); }
  };
  const doUpdate = async () => {
    const errs = validateForFolio(state); setErrors(errs); if (errs.length) return;
    setBusy(true);
    try { await updatePublished(state); setPublished({ ...pf.published, at: new Date().toISOString() }); toast('Published portfolio updated'); }
    catch (e) { setErrors([e.message.includes('Failed to fetch') ? 'Cannot reach the server.' : e.message]); }
    finally { setBusy(false); }
  };
  const doRecover = async () => {
    if (!recSlug.trim() || pin.trim().length < 4) { setErrors(['Enter the portfolio slug and its PIN']); return; }
    setBusy(true);
    try {
      const token = await login(recSlug.trim(), pin.trim());
      setPublished({ slug: recSlug.trim(), token, url: publicUrl(recSlug.trim()), at: new Date().toISOString() });
      setErrors([]); setPin(''); toast('Linked to your existing portfolio');
    } catch (e) { setErrors([e.message.includes('Failed to fetch') ? 'Cannot reach the server.' : e.message]); }
    finally { setBusy(false); }
  };
  const verifyPublished = async () => {
    try { const ok = await exists(pf.published.slug); toast(ok ? 'Published portfolio found' : 'That portfolio no longer exists on the server', ok ? 'ok' : 'bad'); }
    catch (e) { toast('Cannot reach Folio Studio', 'bad'); }
  };

  const panel = {
    template: (<>
      <h3>Choose a template</h3>
      <div className="tpl-grid">{templates.map(([id, name, desc]) => (
        <button key={id} type="button" className={pf.template === id ? 'tpl on' : 'tpl'} onClick={() => patchPortfolio({ template: id })}>
          <span className={`tpl-thumb t-${id}`}><i></i><i></i><i></i></span><b>{name}</b><small>{desc}</small></button>))}</div>
    </>),
    personal: (<>
      <h3>Personal information</h3>
      <div className="form-grid">
        <Field label="Full name"><input value={p.name} onChange={(e) => patchProfile({ name: e.target.value })} /></Field>
        <Field label="Professional headline"><input value={p.headline} onChange={(e) => patchProfile({ headline: e.target.value })} placeholder="Full Stack Developer" /></Field>
        <Field label="Short tagline"><input value={p.tagline} onChange={(e) => patchProfile({ tagline: e.target.value })} /></Field>
        <Field label="Email"><input type="email" value={p.email} onChange={(e) => patchProfile({ email: e.target.value })} /></Field>
        <Field label="Phone"><input value={p.phone} onChange={(e) => patchProfile({ phone: e.target.value })} /></Field>
        <Field label="Location"><input value={p.location} onChange={(e) => patchProfile({ location: e.target.value })} /></Field>
      </div>
      <Field label="Profile photo" hint="Resized to a small JPEG and stored in this browser."><input type="file" accept="image/*" onChange={onPhoto} /></Field>
      {pf.photo && <div className="photo-row"><img src={pf.photo} alt="Your profile" /><button type="button" className="btn-ghost small" onClick={() => patchPortfolio({ photo: '' })}>Remove photo</button></div>}
    </>),
    about: (<>
      <h3>About section</h3>
      <Field label="About me" hint={`${p.bio.length} characters. Aim for 80 or more: who you are, what you build, what you are learning.`}><textarea rows="6" value={p.bio} onChange={(e) => patchProfile({ bio: e.target.value })} /></Field>
    </>),
    skills: (<>
      <h3>Skills</h3>
      <div className="card-actions left"><button type="button" className="btn-ghost small" onClick={importSkills}>{icons.refresh} Import from my skill levels</button></div>
      {pf.skills.map((s, i) => (
        <div key={i} className="row-edit">
          <div className="row-fields skill-row">
            <Field label="Skill"><input value={s.name} onChange={(e) => patchPortfolio({ skills: pf.skills.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} /></Field>
            <Field label="Category"><input value={s.category} onChange={(e) => patchPortfolio({ skills: pf.skills.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)) })} /></Field>
            <Field label={`Level ${s.level}%`}><input type="range" min="0" max="100" step="5" value={s.level} onChange={(e) => patchPortfolio({ skills: pf.skills.map((x, j) => (j === i ? { ...x, level: Number(e.target.value) } : x)) })} /></Field>
          </div>
          <button type="button" className="icon-button small danger" aria-label="Remove skill" onClick={() => patchPortfolio({ skills: pf.skills.filter((_, j) => j !== i) })}>{icons.trash}</button>
        </div>))}
      <button type="button" className="btn-ghost small" onClick={() => patchPortfolio({ skills: [...pf.skills, { name: '', level: 50, category: '' }] })}>{icons.plus} Add skill</button>
    </>),
    projects: (<>
      <h3>Projects to show</h3>
      <p className="muted">Projects come from your <Link to="/projects">Projects</Link> page. Tick the ones to include.</p>
      {state.projects.length === 0 && <p className="muted">You have no projects yet.</p>}
      {state.projects.map((x) => (
        <label key={x.id} className="check-row"><input type="checkbox" checked={pf.projectIds.includes(x.id)} onChange={(e) => patchPortfolio({ projectIds: e.target.checked ? [...pf.projectIds, x.id] : pf.projectIds.filter((i) => i !== x.id) })} />
          <span><b>{x.name}</b><small>{x.status} · {x.github ? 'GitHub link added' : 'no GitHub link'} · {x.live ? 'live demo added' : 'no live demo'}</small></span></label>))}
    </>),
    education: (<><h3>Education</h3><ListEditor items={pf.education} onChange={(v) => patchPortfolio({ education: v })} addLabel="Add education" blank={{ degree: '', institute: '', period: '', details: '' }}
      fields={[{ key: 'degree', label: 'Degree', ph: 'BS Computer Science' }, { key: 'institute', label: 'Institute', ph: 'University name' }, { key: 'period', label: 'Period', ph: '2023 - 2027' }, { key: 'details', label: 'Details', ph: 'Optional', area: true }]} /></>),
    experience: (<><h3>Experience</h3><ListEditor items={pf.experience} onChange={(v) => patchPortfolio({ experience: v })} addLabel="Add experience" blank={{ role: '', company: '', period: '', details: '' }}
      fields={[{ key: 'role', label: 'Role', ph: 'Frontend Intern' }, { key: 'company', label: 'Company', ph: 'Company name' }, { key: 'period', label: 'Period', ph: 'Jun - Aug 2026' }, { key: 'details', label: 'What you did', ph: 'Optional', area: true }]} /></>),
    extras: (<>
      <h3>Certifications</h3>
      <ListEditor items={pf.certifications} onChange={(v) => patchPortfolio({ certifications: v })} addLabel="Add certification" blank={{ name: '', issuer: '', year: '', link: '' }}
        fields={[{ key: 'name', label: 'Name' }, { key: 'issuer', label: 'Issuer' }, { key: 'year', label: 'Year' }, { key: 'link', label: 'Link (https://...)' }]} />
      <h3 className="spaced">Achievements</h3>
      <ListEditor items={pf.achievements} onChange={(v) => patchPortfolio({ achievements: v })} addLabel="Add achievement" blank={{ title: '', details: '' }}
        fields={[{ key: 'title', label: 'Title' }, { key: 'details', label: 'Details', area: true }]} />
      <p className="footnote">When published to Folio Studio these are sent as posts, because Folio has no separate section for them.</p>
    </>),
    links: (<>
      <h3>Links and contact</h3>
      <div className="form-grid">
        <Field label="GitHub profile"><input value={p.github} placeholder="https://github.com/username" onChange={(e) => patchProfile({ github: e.target.value })} /></Field>
        <Field label="LinkedIn profile"><input value={p.linkedin} placeholder="https://linkedin.com/in/username" onChange={(e) => patchProfile({ linkedin: e.target.value })} /></Field>
      </div>
      <p className="muted">Project GitHub and live demo links are edited on the <Link to="/projects">Projects</Link> page. Contact email and phone are on the Personal tab.</p>
    </>),
    appearance: (<>
      <h3>Theme, font and color</h3>
      <Field label="Site theme"><div className="chips">{['light', 'dark'].map((m) => <button key={m} type="button" className={pf.mode === m ? 'chip on' : 'chip'} onClick={() => patchPortfolio({ mode: m })}>{m === 'light' ? 'Light' : 'Dark'}</button>)}</div></Field>
      <Field label="Font"><div className="chips">{[['sans', 'Sans-serif'], ['serif', 'Serif'], ['mono', 'Monospace']].map(([k, l]) => <button key={k} type="button" className={pf.font === k ? 'chip on' : 'chip'} onClick={() => patchPortfolio({ font: k })}>{l}</button>)}</div></Field>
      <Field label="Accent color"><div className="swatch-row">{swatches.map((c) => <button key={c} type="button" aria-label={`Accent ${c}`} className={pf.accent === c ? 'sw on' : 'sw'} style={{ background: c }} onClick={() => patchPortfolio({ accent: c })}></button>)}<input type="color" value={pf.accent} onChange={(e) => patchPortfolio({ accent: e.target.value })} aria-label="Custom accent color" /></div></Field>
    </>),
    publish: (<>
      <h3>Publish to Folio Studio</h3>
      <p className="muted">Folio Studio is built into your dashboard. Publishing creates a real shareable page at <code>/p/your-name</code> stored in your SQL database. Afterwards open the <b>Studio</b> view to edit it, sync GitHub and LinkedIn posts and read messages.</p>
      <div className="form-grid">
                <Field label="Folio template"><select value={pf.folioTemplate} onChange={(e) => patchPortfolio({ folioTemplate: e.target.value })}>{folioTemplates.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field>
      </div>
      <div className="card-actions left"><button type="button" className="btn-ghost small" onClick={checkServer}>Check connection</button>{status && <span className="muted">{status}</span>}</div>
      {errors.length > 0 && <div className="alert bad"><b>Fix these first:</b><ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul></div>}
      {pf.published ? (
        <div className="alert good">
          <b>Published as /p/{pf.published.slug}</b>
          <p><a href={pf.published.url} target="_blank" rel="noopener noreferrer">{pf.published.url}</a></p>
          <div className="card-actions left">
            <button type="button" className="btn-primary small" disabled={busy} onClick={doUpdate}>{busy ? 'Updating...' : 'Update published portfolio'}</button>
            <button type="button" className="btn-ghost small" onClick={() => { navigator.clipboard?.writeText(pf.published.url); toast('Link copied'); }}>Copy link</button>
            <button type="button" className="btn-ghost small" onClick={() => setParams({ view: 'studio' })}>Open in Studio</button>
            <button type="button" className="btn-ghost small" onClick={verifyPublished}>Verify on server</button>
            <button type="button" className="btn-ghost small" onClick={() => { setPublished(null); toast('Unlinked from this browser. The page still exists in Folio Studio.'); }}>Unlink</button>
          </div>
        </div>
      ) : (<>
        <Field label="Edit PIN" hint="At least 4 characters. You need it to edit the page later in Folio Studio. It is not stored here."><input type="password" value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="new-password" /></Field>
        <div className="card-actions left"><button type="button" className="btn-primary" disabled={busy} onClick={doPublish}>{icons.rocket} {busy ? 'Publishing...' : 'Publish Portfolio'}</button></div>
        <details className="details"><summary>Already published before? Link it again</summary>
          <div className="form-grid"><Field label="Portfolio slug"><input value={recSlug} onChange={(e) => setRecSlug(e.target.value)} placeholder="ayesha-khan" /></Field>
            <Field label="Its PIN"><input type="password" value={pin} onChange={(e) => setPin(e.target.value)} /></Field></div>
          <button type="button" className="btn-ghost small" disabled={busy} onClick={doRecover}>Link existing portfolio</button></details>
      </>)}
    </>),
  }[tab];

  return (
    <>
      <PageHeader title="Portfolio Builder" subtitle="Build your portfolio without writing code. Everything on the left updates the live preview.">
        <button type="button" className="btn-ghost" onClick={() => { saveDraft(); toast('Draft saved in this browser'); }}>{icons.save} Save Draft</button>
        <button type="button" className="btn-ghost" onClick={() => setPreview(true)}>{icons.eye} Preview Portfolio</button>
        <button type="button" className="btn-ghost" onClick={downloadHtml}>{icons.download} Download HTML</button>
        <button type="button" className="btn-primary" onClick={() => go('publish')}>{icons.rocket} Publish Portfolio</button>
      </PageHeader>
      <div className="view-switch" role="tablist">
        <button type="button" role="tab" aria-selected={view === 'builder'} className={view === 'builder' ? 'chip on' : 'chip'} onClick={() => setParams({})}>Builder</button>
        <button type="button" role="tab" aria-selected={view === 'studio'} className={view === 'studio' ? 'chip on' : 'chip'} onClick={() => setParams({ view: 'studio' })}>Studio (full Folio editor)</button>
      </div>
      {view === 'studio' ? (
        <section className="card studio">
          <div className="card-head"><h3>Folio Studio</h3>
            <div className="card-actions left"><button type="button" className="btn-ghost small" onClick={linkCreated}>{icons.link} Link the portfolio I created here</button>
              {pf.published && <button type="button" className="btn-ghost small" onClick={() => { navigator.clipboard?.writeText(pf.published.url); toast('Link copied'); }}>Copy public link</button>}</div></div>
          <p className="muted">{pf.published ? `Showing your published portfolio (/p/${pf.published.slug}). You are signed in as its owner, so the edit, template, GitHub sync, LinkedIn sync and inbox tools are available.` : 'Create a portfolio with the full Folio wizard (9 templates, GitHub and LinkedIn sync). Then press "Link the portfolio I created here".'}</p>
          <iframe title="Folio Studio" className="studio-frame" src={pf.published ? `/p/${pf.published.slug}` : '/folio-app/'}></iframe>
        </section>
      ) : (<>
      <p className="muted draft-note">{pf.draftSavedAt ? `Draft saved ${new Date(pf.draftSavedAt).toLocaleString()}.` : 'Changes are kept in this browser automatically. Press Save Draft to mark a version.'}</p>
      <div className="builder">
        <section className="card builder-form">
          <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'tab on' : 'tab'} onClick={() => go(k)}>{l}</button>)}</div>
          <div className="tab-panel">{panel}</div>
        </section>
        <section className="card builder-preview">
          <div className="card-head"><h3>Live preview</h3><span className="badge badge-todo">{templates.find((t) => t[0] === pf.template)[1]}</span></div>
          <div className="preview-box"><ScaledFrame height={760}><PortfolioSite profile={p} portfolio={pf} projects={projects} /></ScaledFrame></div>
        </section>
      </div>
      {preview && (
        <Modal title="Portfolio preview" onClose={() => setPreview(false)} wide>
          <div className="full-preview"><PortfolioSite profile={p} portfolio={pf} projects={projects} /></div>
        </Modal>
      )}
      </>)}
    </>
  );
}

export default PortfolioBuilder;
