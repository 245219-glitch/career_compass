import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { useAuth } from './context/AuthContext';
import { ResetPage, VerifiedPage } from './components/AuthScreens';
import ThemePicker from './components/ThemePicker';
import icons from './data/icons.jsx';
import { api } from './services/api';
import { ROUTES } from './constants/routes';
import { MESSAGES } from './constants/messages';
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import FeaturesPage from './pages/public/FeaturesPage';
import { PortfolioMakerProvider, useApp as useMaker } from './portfolio/context/AppContext.jsx';

// Route-based code splitting: each page is downloaded only when it is opened (React.lazy + dynamic import).
const page = (loader, name = 'default') => lazy(() => loader().then((m) => ({ default: m[name] })));
const Dashboard = page(() => import('./pages/Dashboard'));
const Recommend = page(() => import('./pages/Careers'), 'Recommend'), GapAnalysis = page(() => import('./pages/Careers'), 'GapAnalysis');
const ProfileAnalysis = page(() => import('./pages/GitHub'), 'ProfileAnalysis'), RepoCheck = page(() => import('./pages/GitHub'), 'RepoCheck');
const Portfolio = page(() => import('./pages/Portfolio'));
const ProjectReview = page(() => import('./pages/Projects'), 'ProjectReview'), ProjectIdeas = page(() => import('./pages/Projects'), 'ProjectIdeas');
const Roadmap = page(() => import('./pages/Learning'), 'Roadmap'), Quiz = page(() => import('./pages/Learning'), 'Quiz');
const Market = page(() => import('./pages/Market'), 'Market'), Salary = page(() => import('./pages/Market'), 'Salary');
const CvTools = page(() => import('./pages/CareerTools'), 'CvTools'), Jobs = page(() => import('./pages/CareerTools'), 'Jobs'), Interview = page(() => import('./pages/CareerTools'), 'Interview');
const Admin = page(() => import('./pages/Admin'), 'Admin'), Community = page(() => import('./pages/Admin'), 'Community');
const PortfolioBuilder = page(() => import('./portfolio/pages/PortfolioBuilder.jsx'));
const ResumeMaker = page(() => import('./portfolio/pages/ResumeMaker.jsx'));
import { ADMIN_SECTIONS } from './constants/adminSections';
const PageLoading = () => <p className="muted" role="status">{MESSAGES.loading}</p>;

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
        <main className="dashboard"><Suspense fallback={<PageLoading />}><Comp /></Suspense></main>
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
        <main className="dashboard"><Suspense fallback={<PageLoading />}><Admin section={section} /></Suspense></main>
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
        <p className="muted">{MESSAGES.serverDown}</p>
        <p>Start MySQL (XAMPP), then run <code>npm start</code> in the <code>backend</code> folder.</p>
        <button type="button" className="btn-primary" onClick={retry}>Try again</button>
      </div></div>
    );
  }
  if (status === 'out') {
    return (
      <Routes>
        <Route path={ROUTES.home} element={<HomePage portal="student" />} />
        <Route path={ROUTES.studentPortal} element={<HomePage portal="student" />} />
        <Route path={ROUTES.adminPortal} element={<HomePage portal="admin" />} />
        <Route path={ROUTES.signup} element={<HomePage portal="student" mode="signup" />} />
        <Route path="/login" element={<Navigate to={ROUTES.studentPortal} replace />} />
        <Route path={ROUTES.about} element={<AboutPage />} />
        <Route path={ROUTES.features} element={<FeaturesPage />} />
        <Route path={ROUTES.reset} element={<ResetPage />} />
        <Route path={ROUTES.verified} element={<VerifiedPage />} />
        <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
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
