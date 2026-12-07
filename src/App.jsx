import { useEffect, useState } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { useAuth } from './context/AuthContext';
import AuthPage from './components/AuthPage';
import { ResetPage, VerifiedPage } from './components/AuthScreens';
import ThemePicker from './components/ThemePicker';
import icons from './data/icons.jsx';
import { api } from './utils/api';
import Dashboard from './pages/Dashboard';
import { Recommend, GapAnalysis } from './pages/Careers';
import { ProfileAnalysis, RepoCheck } from './pages/GitHub';
import Portfolio from './pages/Portfolio';
import { ProjectReview, ProjectIdeas } from './pages/Projects';
import { Roadmap, Quiz } from './pages/Learning';
import { Market, Salary } from './pages/Market';
import { CvTools, Jobs, Interview } from './pages/CareerTools';
import { Admin, Community, ADMIN_SECTIONS } from './pages/Admin';
import PortfolioBuilder from './portfolio/pages/PortfolioBuilder.jsx';
import ResumeMaker from './portfolio/pages/ResumeMaker.jsx';
import { PortfolioMakerProvider, useApp as useMaker } from './portfolio/context/AppContext.jsx';

// One entry per feature. Add a feature = add a line here.
const NAV = [
  ['Overview', [['dash', 'Dashboard', '🧭', Dashboard]]],
  ['Career', [
    ['rec', 'Skills to Career', '🎯', Recommend], ['gap', 'Skill Gap', '📐', GapAnalysis],
    ['road', 'Roadmap', '🗺️', Roadmap], ['quiz', 'Skill Quiz', '✅', Quiz],
    ['market', 'Market Demand', '📈', Market], ['salary', 'Salary', '💰', Salary],
  ]],
  ['Profile', [
    ['prof', 'GitHub & LinkedIn', '🔗', ProfileAnalysis], ['repo', 'Repo Quality', '🔍', RepoCheck],
    ['port', 'Portfolio', '🖼️', Portfolio], ['maker', 'Portfolio Maker', '🎨', PortfolioBuilder],
    ['resume', 'Resume Maker', '📝', ResumeMaker], ['cv', 'CV Analyzer', '📄', CvTools],
  ]],
  ['Build & Apply', [
    ['review', 'Project Review', '🏢', ProjectReview], ['ideas', 'Project Ideas', '💡', ProjectIdeas],
    ['jobs', 'Job Matching', '💼', Jobs], ['intv', 'Interview Prep', '🎤', Interview],
  ]],
  ['Platform', [['comm', 'Community', '🤝', Community]]],
];

function VerifyBanner() {
  const { user, devLink, setDevLink } = useAuth(), { toast } = useMaker();
  if (user.emailVerified || user.provider) return null;
  const resend = async () => { try { const r = await api('/api/auth/verify/send', { method: 'POST', body: {} }); if (r.devLink) setDevLink(r.devLink); toast('Verification email sent'); } catch (e) { toast(e.message, 'bad'); } };
  return <div className="verify-banner" role="status">Please verify your email address. <button type="button" className="text-link as-button" onClick={resend}>Resend email</button>{devLink && <> · <a href={devLink} className="text-link">Development mode: verify now</a></>}</div>;
}

function Shell() {
  const { saveStatus } = useApp();
  const { user, logout } = useAuth();
  const [page, setPage] = useState('dash');
  const [open, setOpen] = useState(false);
  const nav = NAV;
  const pages = Object.fromEntries(nav.flatMap(([, items]) => items).map(([id, label, icon, Comp]) => [id, { label, icon, Comp }]));
  const { Comp } = pages[page] || pages.dash;
  useEffect(() => { window.scrollTo(0, 0); }, [page]);
  // The SkillPath builders link to "/projects": open Project Review (this app's projects page) instead.
  const { pathname } = useLocation(), navigate = useNavigate();
  useEffect(() => { if (pathname === '/projects') { setPage('review'); navigate('/', { replace: true }); } }, [pathname, navigate]);

  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand"><span className="brand-mark">{icons.logo}</span><span className="brand-name">CareerCompass</span></div>
        <nav className="nav-list">
          {nav.map(([group, items]) => (
            <div key={group}>
              <p className="nav-label">{group}</p>
              {items.map(([id, label, icon]) => (
                <button key={id} type="button" className={page === id ? 'nav-link active' : 'nav-link'} onClick={() => { setPage(id); setOpen(false); }}>
                  <span>{icon}</span>{label}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      {open && <button type="button" className="nav-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)}></button>}
      <div className="main-area">
        <header className="topbar">
          <button type="button" className="menu-button" onClick={() => setOpen(true)} aria-label="Open navigation menu">{icons.menu}</button>
          <div className="topbar-title">
            <p className="topbar-hello">Hi, {user.name}</p>
            <p className="topbar-sub">Your skills, your direction.</p>
          </div>
          <div className="topbar-actions">
            {saveStatus && <span className={`save-pill ${saveStatus}`} role="status">{saveStatus === 'saving' ? 'Saving...' : saveStatus === 'error' ? 'Not saved' : 'Saved'}</span>}
            <button type="button" className="btn-ghost small" onClick={() => window.print()}>Export PDF</button>
            <ThemePicker />
            <button type="button" className="btn-ghost small" onClick={logout}>Log out</button>
          </div>
        </header>
        <VerifyBanner />
        <main className="dashboard"><Comp /></main>
      </div>
    </div>
  );
}

// The administrator is not a student: they get their own console with full control and none of the student tools.
function AdminShell() {
  const { user, logout } = useAuth();
  const [section, setSection] = useState('dash');
  const [open, setOpen] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, [section]);
  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand"><span className="brand-mark">{icons.logo}</span><span className="brand-name">CareerCompass</span></div>
        <nav className="nav-list">
          <p className="nav-label">Administration</p>
          {ADMIN_SECTIONS.map(([id, label, icon]) => (
            <button key={id} type="button" className={section === id ? 'nav-link active' : 'nav-link'} onClick={() => { setSection(id); setOpen(false); }}><span>{icon}</span>{label}</button>
          ))}
        </nav>
      </aside>
      {open && <button type="button" className="nav-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)}></button>}
      <div className="main-area">
        <header className="topbar">
          <button type="button" className="menu-button" onClick={() => setOpen(true)} aria-label="Open navigation menu">{icons.menu}</button>
          <div className="topbar-title"><p className="topbar-hello">Hi, {user.name}</p><p className="topbar-sub">Administrator console</p></div>
          <div className="topbar-actions"><ThemePicker /><button type="button" className="btn-ghost small" onClick={logout}>Log out</button></div>
        </header>
        <main className="dashboard"><Admin section={section} /></main>
      </div>
    </div>
  );
}

function App() {
  const { status, user, retry } = useAuth();
  if (status === 'loading') return <div className="boot"><span className="spinner"></span><p>Loading CareerCompass...</p></div>;
  if (status === 'offline') {
    return (
      <div className="login-wrap"><div className="card login-card">
        <h1>Server not reachable</h1>
        <p className="muted">CareerCompass needs its server (with MySQL) to log you in.</p>
        <p>Start MySQL (XAMPP), then run <code>npm start</code> in the project folder.</p>
        <button type="button" className="btn-primary" onClick={retry}>Try again</button>
      </div></div>
    );
  }
  if (status === 'out') {
    return (
      <Routes>
        <Route path="/reset" element={<ResetPage />} />
        <Route path="/verified" element={<VerifiedPage />} />
        <Route path="/signup" element={<AuthPage key="s" initial="signup" />} />
        <Route path="*" element={<AuthPage key="l" initial="login" />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route path="/verified" element={<VerifiedPage />} />
      <Route path="*" element={user.role === 'admin'
        ? <AppProvider key={user.id}><PortfolioMakerProvider><AdminShell /></PortfolioMakerProvider></AppProvider>
        : <AppProvider key={user.id}><PortfolioMakerProvider><Shell /></PortfolioMakerProvider></AppProvider>} />
    </Routes>
  );
}

export default App;
