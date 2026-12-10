import { Link } from 'react-router-dom';
import PublicLayout from '../../components/public/PublicLayout.jsx';
import { pubIcons } from '../../components/public/publicIcons.jsx';
import { ROUTES } from '../../constants/routes.js';

const STUDENT = [
  ['🎯', 'Skills to Career', 'Match your skills to careers and see your best fits.'], ['📐', 'Skill Gap', 'See exactly which skills you still need for your target.'],
  ['🗺️', 'Roadmap', 'A step-by-step learning plan for the missing skills.'], ['✅', 'Skill Quiz', 'Prove your skills with quick quizzes.'],
  ['📈', 'Market & Salary', 'Demand and salary ranges for Pakistan and worldwide.'], ['🔗', 'GitHub & LinkedIn', 'Import your repositories and profile data.'],
  ['🎨', 'Portfolio Maker', 'Publish a portfolio site with live preview.'], ['📝', 'Resume Maker', 'Six templates, export to PDF or HTML.'],
  ['📄', 'CV Analyzer', 'Check your CV and get improvement tips.'], ['💼', 'Job Matching', 'Find roles that fit your skills.'],
  ['🎤', 'Interview Prep', 'Practice questions for your target career.'], ['🤝', 'Mentors', 'Request mentorship from experienced people.'],
];
const ADMIN = [['👥', 'User management', 'Create, edit, disable, reset passwords and delete accounts.'], ['🧩', 'Career catalog', 'Add and edit careers, skills, salaries and demand.'], ['✅', 'Quiz bank', 'Manage the skill quiz questions.'], ['🤝', 'Mentorship', 'Approve or decline mentor requests.'], ['🖼️', 'Portfolios', 'Review and remove published portfolios.'], ['🧾', 'Activity log', 'Searchable, sortable, paginated audit trail.']];

function FeatureGrid({ items }) {
  return <div className="pub-cards four">{items.map(([i, t, d]) => <article key={t} className="pub-card small"><span className="emoji">{i}</span><h3>{t}</h3><p>{d}</p></article>)}</div>;
}

function FeaturesPage() {
  return (
    <PublicLayout>
      <section className="pub-section">
        <p className="eyebrow dark">FEATURES</p>
        <h1 className="pub-h1">Everything you need to go from skills to career.</h1>
        <h2 className="pub-h2 sub"><span>{pubIcons.cap}</span>For students</h2>
        <FeatureGrid items={STUDENT} />
      </section>
      <section className="pub-section alt">
        <h2 className="pub-h2 sub"><span>{pubIcons.shieldCheck}</span>For administrators</h2>
        <FeatureGrid items={ADMIN} />
        <div className="cta-row"><Link to={ROUTES.signup} className="btn-primary">Get Started</Link><Link to={ROUTES.adminPortal} className="btn-ghost">Admin Portal</Link></div>
      </section>
    </PublicLayout>
  );
}

export default FeaturesPage;
