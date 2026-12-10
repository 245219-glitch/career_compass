// Icons and the logo used by the public pages (navbar, landing page, About, Features).
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true };
const stroke = { ...base, fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' };

export function CompassLogo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="compass-logo">
      <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="1" opacity=".5" strokeDasharray="2 3" />
      <path d="M33 13 27 27 13 35 21 21z" fill="currentColor" />
      <path d="M13 35 21 21 27 27z" fill="currentColor" opacity=".55" />
      <circle cx="24" cy="24" r="2.4" fill="var(--logo-hole, #fff)" />
      <path d="M24 2v4M24 42v4M2 24h4M42 24h4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export const pubIcons = {
  home: <svg {...base}><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z" /></svg>,
  cap: <svg {...base}><path d="M12 3 1 9l11 6 9-4.9V17h2V9z" /><path d="M5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8z" /></svg>,
  shieldCheck: <svg {...base}><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z" /><path d="m8.6 12 2.4 2.4 4.6-4.8" fill="none" stroke="var(--logo-hole, #fff)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  people: <svg {...base}><circle cx="8" cy="8" r="3.2" /><circle cx="16.5" cy="9" r="2.6" /><path d="M2 20c0-3.6 2.7-6 6-6s6 2.4 6 6z" /><path d="M14.6 14.3c.6-.2 1.3-.3 1.9-.3 3 0 5.5 2 5.5 5.2V20h-6.2c0-2.3-.5-4-1.2-5.7z" /></svg>,
  chart: <svg {...base}><rect x="3" y="12" width="4" height="9" rx="1" /><rect x="10" y="7" width="4" height="14" rx="1" /><rect x="17" y="3" width="4" height="18" rx="1" /></svg>,
  bolt: <svg {...base}><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg>,
  briefcase: <svg {...base}><path d="M9 4a2 2 0 0 0-2 2v1H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3V6a2 2 0 0 0-2-2zm0 2h6v1H9z" /><rect x="10.5" y="11" width="3" height="3" rx=".6" fill="var(--logo-hole, #fff)" /></svg>,
  trophy: <svg {...base}><path d="M7 3h10v5a5 5 0 0 1-10 0z" /><path d="M7 5H3v1.5A4 4 0 0 0 7 10.4M17 5h4v1.5a4 4 0 0 1-4 3.9" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M11 13h2v4h3v3H8v-3h3z" /></svg>,
  rocket: <svg {...base}><path d="M14 3c4-1 7-1 7-1s0 3-1 7l-6 6-5-5z" /><path d="M5 15c-1.6 1-2.2 4-2.2 6 2 0 5-.6 6-2.2z" /><circle cx="15.5" cy="8.5" r="1.7" fill="var(--logo-hole, #fff)" /></svg>,
  chevron: <svg {...stroke} width="16" height="16"><path d="m6 9 6 6 6-6" /></svg>,
  arrow: <svg {...stroke} width="18" height="18"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  sun: <svg {...stroke} width="15" height="15"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" /></svg>,
  moon: <svg {...base} width="15" height="15"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" /></svg>,
  menu: <svg {...stroke} width="22" height="22"><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  close: <svg {...stroke} width="22" height="22"><path d="M6 6l12 12M18 6 6 18" /></svg>,
  user: <svg {...base} width="18" height="18"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>,
};
