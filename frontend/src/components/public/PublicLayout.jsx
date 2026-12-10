import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import PublicNavbar from './PublicNavbar.jsx';
import PublicFooter from './PublicFooter.jsx';

// Navbar + page + footer for the logged-out pages.
function PublicLayout({ children, footer = true, className = '' }) {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className={`pub-page ${className}`}>
      <PublicNavbar />
      <main>{children}</main>
      {footer && <PublicFooter />}
    </div>
  );
}

export default PublicLayout;
