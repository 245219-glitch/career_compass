import { Link } from 'react-router-dom';
import { CompassLogo } from './publicIcons.jsx';
import { ROUTES } from '../../constants/routes.js';

function PublicFooter() {
  return (
    <footer className="pub-footer">
      <div className="pub-footer-in">
        <div className="pub-footer-brand"><CompassLogo size={30} /><span>CareerCompass</span><small>Plan • Learn • Achieve</small></div>
        <nav aria-label="Footer">
          <Link to={ROUTES.home}>Home</Link><Link to={ROUTES.about}>About</Link><Link to={ROUTES.features}>Features</Link>
          <Link to={ROUTES.studentPortal}>Student Portal</Link><Link to={ROUTES.adminPortal}>Admin Portal</Link>
        </nav>
        <p>© {new Date().getFullYear()} CareerCompass. Built for the Full Stack Development lab, Air University Kamra.</p>
      </div>
    </footer>
  );
}

export default PublicFooter;
