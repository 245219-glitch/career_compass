import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useApp as useCareerCompass } from '../../context/AppContext';

// The SkillPath Portfolio Builder (pages/PortfolioBuilder.jsx) is used unchanged. It expects SkillPath's context API
// (state.profile / portfolio / projects / skills, patchProfile, patchPortfolio, saveDraft, setPublished, toast).
// This bridge provides exactly that API and fills it from CareerCompass data:
//   skills   <- the skills chosen in "Skills to Career"
//   projects <- projects added in "Project Review"
//   profile, portfolio and resume edits are saved in CareerCompass under `maker`.
// The SkillPath Resume Maker (pages/ResumeMaker.jsx) uses the same bridge.
const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const SWATCH = '#B8693A';
const blankProfile = (u, target) => ({ name: u.name || '', email: u.email || '', phone: '', location: '', headline: target || 'Aspiring Developer', tagline: '', bio: 'Aspiring developer building real projects.', github: '', linkedin: '' });
const blankResume = () => ({ template: 'sidebar', accent: SWATCH, font: 'sans', showPhoto: true, photo: '', languages: [{ name: 'English', level: 'Professional' }], experience: [], education: [], certifications: [], achievements: [], sections: { summary: true, experience: true, education: true, skills: true, projects: true, certifications: true, achievements: true, languages: true } });
const blankPortfolio = () => ({ template: 'minimal', mode: 'light', accent: SWATCH, font: 'sans', folioTemplate: 'minimal', photo: '', education: [], experience: [], certifications: [], achievements: [], draftSavedAt: null, published: null });

export function PortfolioMakerProvider({ children }) {
  const cc = useCareerCompass();
  const [toasts, setToasts] = useState([]);
  const maker = cc.maker || {};

  const projects = useMemo(() => cc.projects.map((p) => ({ id: p.name, name: p.name, description: p.desc || '', tech: p.lang ? [p.lang] : [], status: 'Completed', github: p.url || '', live: p.homepage || '' })), [cc.projects]);
  const skillLevels = useMemo(() => Object.fromEntries(cc.skills.map((s) => [s, 3])), [cc.skills]);
  const profile = useMemo(() => ({ ...blankProfile(cc.user, cc.target), ...(maker.profile || {}) }), [cc.user, cc.target, maker.profile]);
  const portfolio = useMemo(() => ({
    ...blankPortfolio(),
    skills: cc.skills.map((s) => ({ name: s, level: 75, category: 'General' })),
    projectIds: projects.map((p) => p.id),
    ...(maker.portfolio || {}),
  }), [cc.skills, projects, maker.portfolio]);

  const resume = useMemo(() => ({
    ...blankResume(),
    summary: profile.bio,
    skillGroups: cc.skills.length ? [{ title: 'Skills', items: cc.skills.join(', ') }] : [],
    projectIds: projects.slice(0, 3).map((p) => p.id),
    ...(maker.resume || {}),
  }), [profile.bio, cc.skills, projects, maker.resume]);

  const state = useMemo(() => ({ profile, portfolio, resume, projects, skills: skillLevels, settings: {} }), [profile, portfolio, resume, projects, skillLevels]);

  const patch = useCallback((part, p) => cc.set((prev) => ({ maker: { ...(prev.maker || {}), [part]: { ...((prev.maker || {})[part] || {}), ...p } } })), [cc.set]); // eslint-disable-line react-hooks/exhaustive-deps
  const toast = useCallback((text, kind = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const value = useMemo(() => ({
    state, toast,
    patchProfile: (p) => patch('profile', p),
    patchPortfolio: (p) => patch('portfolio', p),
    patchResume: (p) => patch('resume', p),
    patchSettings: () => {},
    saveDraft: () => patch('portfolio', { draftSavedAt: new Date().toISOString() }),
    setPublished: (pub) => patch('portfolio', { published: pub }),
  }), [state, patch, toast]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>)}</div>
    </Ctx.Provider>
  );
}
