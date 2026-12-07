import { renderToStaticMarkup } from 'react-dom/server';
import ResumeSheet from '../components/ResumeSheet.jsx';
import resumeCss from '../styles/resume.css?raw';

const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

export function buildResumeHtml(profile, resume, projects) {
  const body = renderToStaticMarkup(<ResumeSheet profile={profile} resume={resume} projects={projects} />);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(profile.name)} - Resume</title><style>${resumeCss}\n@page{size:A4;margin:0}body{margin:0;background:#e9e9ec}@media screen{.rs{margin:20px auto;box-shadow:0 4px 24px rgba(0,0,0,.15)}}@media print{body{background:#fff}.rs{margin:0;box-shadow:none}}</style></head><body>${body}</body></html>`;
}

export function downloadResumeHtml(profile, resume, projects) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buildResumeHtml(profile, resume, projects)], { type: 'text/html' }));
  a.download = `${(profile.name || 'resume').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-resume.html`;
  a.click(); URL.revokeObjectURL(a.href);
}

// Prints the resume from a hidden frame so the user can choose "Save as PDF" (no new tab needed).
export function printResume(profile, resume, projects) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(frame);
  const d = frame.contentDocument;
  d.open(); d.write(buildResumeHtml(profile, resume, projects)); d.close();
  setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 3000); }, 350);
}
