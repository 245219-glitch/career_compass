// LinkedIn link previews. LinkedIn has no public API for reading a profile or posts and blocks most server requests,
// so this reads what LinkedIn publishes for each link (Open Graph: title, text, image, video) and says clearly when it was blocked.
const decode = (t) => String(t || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/\s+/g, ' ').trim();
const og = (html, k) => { const m = html.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]*content=["\']([^"\']*)["\']', 'i')) || html.match(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + k + '["\']', 'i')); return m ? decode(m[1]) : ''; };
const httpsUrl = (v) => { try { const u = new URL(decode(v)); return u.protocol === 'https:' ? u.href : ''; } catch (e) { return ''; } };
const liUrl = (v) => { try { const u = new URL(String(v || '').trim()); return u.protocol === 'https:' && /(^|\.)linkedin\.com$/i.test(u.hostname) ? u : null; } catch (e) { return null; } };
async function linkedinPreview(raw) {
  const u = liUrl(raw); if (!u) return { url: String(raw).slice(0, 200), ok: false, error: 'Only https://www.linkedin.com links are supported' };
  const kind = /^\/in\//i.test(u.pathname) ? 'profile' : /^\/(posts|feed\/update|pulse)\//i.test(u.pathname) ? 'post' : 'other';
  const out = { url: u.origin + u.pathname, kind, title: '', description: '', image: '', video: '', fetched: false };
  try {
    const r = await fetch(u.href, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CareerCompass/1.0; link preview)', Accept: 'text/html', 'Accept-Language': 'en' } });
    if (r.status === 200) {
      const html = (await r.text()).slice(0, 400000);
      out.title = og(html, 'og:title'); out.description = og(html, 'og:description') || og(html, 'description');
      out.image = httpsUrl(og(html, 'og:image')); out.video = httpsUrl(og(html, 'og:video:secure_url') || og(html, 'og:video:url') || og(html, 'og:video'));
      out.fetched = !!(out.title || out.description || out.image);
    }
  } catch (e) { /* blocked or offline: fall back to the link itself */ }
  if (!out.title) { // readable guesses from the link
    if (kind === 'profile') { const slug = (u.pathname.split('/')[2] || '').replace(/-[a-z0-9]{6,}$/i, ''); out.title = slug.split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || 'LinkedIn profile'; }
    else { const m = u.pathname.match(/\/posts\/([^_/]+)_([^/]+?)-(?:share|activity|ugcPost)-\d+/i); out.title = m ? decode(m[2].replace(/-/g, ' ')).replace(/^./, (x) => x.toUpperCase()) : 'LinkedIn post'; out.author = m ? m[1].replace(/-[a-z0-9]{6,}$/i, '').replace(/-/g, ' ') : ''; }
  }
  out.title = out.title.slice(0, 200); out.description = out.description.slice(0, 800); out.ok = true;
  return out;
}

module.exports = { linkedinPreview };
