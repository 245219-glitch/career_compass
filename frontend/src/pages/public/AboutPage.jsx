import { Link } from 'react-router-dom';
import PublicLayout from '../../components/public/PublicLayout.jsx';
import { pubIcons } from '../../components/public/publicIcons.jsx';
import { ROUTES } from '../../constants/routes.js';

const STEPS = [['1', 'Tell us your skills', 'Pick the skills you already have and the career you are aiming for.'], ['2', 'See the gap', 'CareerCompass compares your skills with real career requirements and scores your readiness from 0 to 100.'], ['3', 'Follow the roadmap', 'Learn the missing skills, prove them with quizzes and projects, then publish a portfolio and resume.']];

function AboutPage() {
  return (
    <PublicLayout>
      <section className="pub-section">
        <p className="eyebrow dark">ABOUT</p>
        <h1 className="pub-h1">Know your skills. Build your future.</h1>
        <p className="pub-lead">CareerCompass is a full stack web application that helps students and job seekers find the career their skills already point to, close the gaps, and present themselves with a portfolio and resume. It was built for the Full Stack Development lab (CS-301L) at Air University, Kamra Campus, with a React frontend, a Node.js / Express backend and a MySQL database.</p>
      </section>
      <section className="pub-section alt">
        <h2 className="pub-h2">How it works</h2>
        <div className="pub-cards three">{STEPS.map(([n, t, d]) => <article key={n} className="pub-card"><span className="step-no">{n}</span><h3>{t}</h3><p>{d}</p></article>)}</div>
      </section>
      <section className="pub-section">
        <h2 className="pub-h2">Two portals, two roles</h2>
        <div className="pub-cards two">
          <article className="pub-card"><span className="big-ico">{pubIcons.cap}</span><h3>Student Portal</h3><p>Students sign up and log in to match skills to careers, take skill quizzes, track market demand, analyse GitHub and LinkedIn, and build a portfolio and resume. Their data is saved to their own account.</p><Link to={ROUTES.studentPortal} className="btn-primary">Open the Student Portal</Link></article>
          <article className="pub-card"><span className="big-ico">{pubIcons.shieldCheck}</span><h3>Admin Portal</h3><p>Administrators manage users, the career catalog, quiz questions, mentorship requests and published portfolios, and review the activity log. The server checks the administrator role on every request.</p><Link to={ROUTES.adminPortal} className="btn-primary">Open the Admin Portal</Link></article>
        </div>
      </section>
      <section className="pub-section alt">
        <h2 className="pub-h2">Built with</h2>
        <div className="chips-row">{['React + Vite', 'Node.js + Express', 'MySQL', 'Sequelize ORM', 'REST API', 'Cookie sessions + scrypt'].map((t) => <span key={t} className="chip">{t}</span>)}</div>
      </section>
    </PublicLayout>
  );
}

export default AboutPage;
