import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Page, Card, download } from '../components/ui';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function buildSite({ name, bio, skills, projects }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} | Portfolio</title>
<style>body{font-family:system-ui,sans-serif;margin:0;background:#f3f6f9;color:#0f2a43}main{max-width:760px;margin:auto;padding:48px 20px}
h1{font-size:2.6rem;margin:0}.pill{display:inline-block;background:#0e9f8e;color:#fff;border-radius:99px;padding:4px 12px;margin:4px 4px 0 0}
.card{background:#fff;border-radius:14px;padding:18px;margin:12px 0;box-shadow:0 2px 10px #0001}</style></head>
<body><main><h1>${esc(name)}</h1><p>${esc(bio)}</p><h2>Skills</h2>${skills.map((s) => `<span class="pill">${esc(s)}</span>`).join('')}
<h2>Projects</h2>${projects.map((p) => `<div class="card"><b>${esc(p.name)}</b><p>${esc(p.desc)}</p></div>`).join('') || '<p>Coming soon.</p>'}</main></body></html>`;
}

export default function Portfolio() {
  const { user, skills, projects } = useApp();
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState('Aspiring developer building real projects.');
  const html = buildSite({ name, bio, skills, projects });
  return (
    <Page title="Portfolio Generator" hint="Built from your skills and reviewed projects. Download it and host it on GitHub Pages or Netlify.">
      <div className="grid two">
        <Card title="Details">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
          <p className="muted">{skills.length} skills and {projects.length} projects included.</p>
          <button className="btn" onClick={() => download('portfolio.html', html)}>Download portfolio.html</button>
        </Card>
        <Card title="Live preview"><iframe title="Portfolio preview" className="preview" srcDoc={html} /></Card>
      </div>
    </Page>
  );
}
