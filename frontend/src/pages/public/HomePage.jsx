import { Link } from 'react-router-dom';
import PublicLayout from '../../components/public/PublicLayout.jsx';
import HeroIllustration from '../../components/public/HeroIllustration.jsx';
import AuthCard from '../../components/auth/AuthCard.jsx';
import { pubIcons } from '../../components/public/publicIcons.jsx';
import { ROUTES } from '../../constants/routes.js';

const POINTS = [['chart', 'Skill-to-Career Matching'], ['bolt', 'Personalized Roadmap'], ['briefcase', 'Portfolio Builder'], ['trophy', 'Achieve Your Goals']];

// Landing page: hero on the left, log-in card on the right. `portal` and `mode` come from the route (/, /student, /admin, /signup).
function HomePage({ portal = 'student', mode = 'login' }) {
  return (
    <PublicLayout footer={false} className="home">
      <section className="hero">
        <div className="hero-bg" aria-hidden="true"></div>
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">CAREERCOMPASS</p>
            <h1>Find the career your skills <em>already</em> point to.</h1>
            <p className="lead">Match your skills to careers, close the gaps, and build a personalized roadmap to success.</p>
            <ul className="hero-points">{POINTS.map(([ico, label]) => <li key={label}><span>{pubIcons[ico]}</span>{label}</li>)}</ul>
            <div className="hero-cta">
              <Link to={ROUTES.signup} className="btn-cream">Get Started {pubIcons.arrow}</Link>
              <Link to={ROUTES.features} className="learn-more">Learn More</Link>
            </div>
          </div>
          <HeroIllustration />
          <div className="hero-card"><AuthCard key={portal + mode} portal={portal} initialMode={mode} /></div>
        </div>
      </section>
      <section className="wave-strip">
        <div className="wave-in">
          <Link to={ROUTES.studentPortal} className="strip-item"><span>{pubIcons.people}</span><div><b>For Students</b><small>Discover your potential</small></div></Link>
          <Link to={ROUTES.adminPortal} className="strip-item"><span>{pubIcons.shieldCheck}</span><div><b>For Admins</b><small>Manage and empower</small></div></Link>
          <Link to={ROUTES.features} className="strip-item"><span>{pubIcons.rocket}</span><div><b>Build Your Future</b><small>One skill at a time</small></div></Link>
        </div>
      </section>
    </PublicLayout>
  );
}

export default HomePage;
