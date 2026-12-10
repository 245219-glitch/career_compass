import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { CompassLogo, pubIcons } from './publicIcons.jsx';
import { ROUTES } from '../../constants/routes.js';
import { MESSAGES } from '../../constants/messages.js';
import { isDarkTheme, toggleDarkLight } from '../../utils/theme.js';

// Navbar of the public pages: Home, About, Features, a Portal menu (Student / Admin) and the light / dark switch.
function PublicNavbar() {
  const navigate = useNavigate(), { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false), [portalOpen, setPortalOpen] = useState(false);
  const [dark, setDark] = useState(() => isDarkTheme(document.documentElement.getAttribute('data-theme')));
  const portalRef = useRef(null);

  useEffect(() => { setMenuOpen(false); setPortalOpen(false); }, [pathname]);
  useEffect(() => {
    const close = (e) => { if (portalRef.current && !portalRef.current.contains(e.target)) setPortalOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setPortalOpen(false); setMenuOpen(false); } };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, []);

  const goPortal = (path) => { setPortalOpen(false); setMenuOpen(false); navigate(path); };
  const onPortalPage = pathname === ROUTES.studentPortal || pathname === ROUTES.adminPortal || pathname === ROUTES.signup;
  const link = ({ isActive }) => (isActive ? 'pub-link active' : 'pub-link');

  return (
    <header className="pub-nav-wrap">
      <nav className="pub-nav" aria-label="Main">
        <Link to={ROUTES.home} className="pub-brand" aria-label="CareerCompass home"><CompassLogo size={38} /><span>Career<b>Compass</b></span></Link>

        <div className={`pub-links ${menuOpen ? 'open' : ''}`}>
          <NavLink to={ROUTES.home} end className={link}><span className="pub-ico">{pubIcons.home}</span>Home</NavLink>
          <NavLink to={ROUTES.about} className={link}>About</NavLink>
          <NavLink to={ROUTES.features} className={link}>Features</NavLink>

          <div className="pub-portal" ref={portalRef}>
            <button type="button" className={`pub-portal-btn ${onPortalPage ? 'on' : ''}`} aria-haspopup="menu" aria-expanded={portalOpen} onClick={() => setPortalOpen(!portalOpen)}>
              <span className="pub-ico">{pubIcons.people}</span>Portal<span className={`chev ${portalOpen ? 'up' : ''}`}>{pubIcons.chevron}</span>
            </button>
            {portalOpen && (
              <div className="pub-menu" role="menu">
                <button type="button" role="menuitem" className={pathname === ROUTES.studentPortal ? 'sel' : ''} onClick={() => goPortal(ROUTES.studentPortal)}><span>{pubIcons.cap}</span>{MESSAGES.portal.student.name}</button>
                <button type="button" role="menuitem" className={pathname === ROUTES.adminPortal ? 'sel' : ''} onClick={() => goPortal(ROUTES.adminPortal)}><span>{pubIcons.shieldCheck}</span>{MESSAGES.portal.admin.name}</button>
              </div>
            )}
          </div>
        </div>

        <div className="pub-right">
          <button type="button" className={`mode-switch ${dark ? 'dark' : ''}`} role="switch" aria-checked={dark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => { toggleDarkLight(); setDark(isDarkTheme(document.documentElement.getAttribute('data-theme'))); }}>
            <span className="sun">{pubIcons.sun}</span><span className="moon">{pubIcons.moon}</span><i></i>
          </button>
          <button type="button" className="pub-burger" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? pubIcons.close : pubIcons.menu}</button>
        </div>
      </nav>
    </header>
  );
}

export default PublicNavbar;
