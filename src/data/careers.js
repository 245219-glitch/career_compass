// Seed data. Replace with API calls once the backend exists (Admin page edits this at runtime).
const c = (name, icon, skills, salary, usd, pk, global) => ({ name, icon, skills, salary, usd, demand: { pk, global } });

// salary = PKR thousands / month [junior, mid, senior]; usd = USD thousands / year
export const CAREERS = [
  c('Frontend Developer', '🖥️', ['HTML', 'CSS', 'JavaScript', 'React', 'Git', 'TypeScript', 'Testing'], [80, 180, 350], [45, 85, 130], 88, 82),
  c('Backend Developer', '⚙️', ['Node.js', 'SQL', 'REST APIs', 'Git', 'Docker', 'MongoDB', 'Testing'], [90, 200, 400], [55, 95, 145], 80, 85),
  c('Full Stack Developer', '🧩', ['JavaScript', 'React', 'Node.js', 'SQL', 'MongoDB', 'Git', 'REST APIs', 'Docker'], [95, 220, 420], [55, 100, 150], 92, 88),
  c('Data Scientist', '📊', ['Python', 'SQL', 'Statistics', 'Pandas', 'Machine Learning', 'Data Visualization'], [110, 250, 480], [65, 115, 170], 70, 90),
  c('ML Engineer', '🤖', ['Python', 'Machine Learning', 'Deep Learning', 'Statistics', 'Docker', 'Git'], [130, 300, 550], [75, 130, 190], 62, 92),
  c('DevOps Engineer', '🚀', ['Linux', 'Docker', 'CI/CD', 'Git', 'AWS', 'Kubernetes', 'Python'], [110, 260, 480], [65, 115, 165], 68, 84),
  c('Mobile Developer', '📱', ['JavaScript', 'React Native', 'Flutter', 'Git', 'REST APIs', 'Testing'], [85, 190, 360], [50, 90, 135], 75, 72),
  c('UI/UX Designer', '🎨', ['Figma', 'User Research', 'Wireframing', 'CSS', 'Prototyping'], [70, 150, 300], [40, 75, 115], 66, 70),
  c('QA Engineer', '🧪', ['Testing', 'Selenium', 'JavaScript', 'SQL', 'Git', 'CI/CD'], [70, 150, 280], [40, 70, 105], 58, 64),
  c('Cybersecurity Analyst', '🛡️', ['Linux', 'Networking', 'Python', 'Security Fundamentals', 'SQL'], [100, 230, 440], [60, 105, 160], 55, 86),
];

export const ALL_SKILLS = [...new Set(CAREERS.flatMap((x) => x.skills))].sort();

// [question, options, correctIndex]
export const QUIZ = {
  JavaScript: [
    ['Which keyword declares a block-scoped variable?', ['var', 'let', 'def', 'dim'], 1],
    ['What does [1,2,3].map(x => x * 2) return?', ['[1,2,3]', '[2,4,6]', '6', 'undefined'], 1],
    ['Which method converts JSON text to an object?', ['JSON.parse', 'JSON.stringify', 'JSON.object', 'JSON.load'], 0],
  ],
  React: [
    ['Which hook stores component state?', ['useEffect', 'useState', 'useRef', 'useMemo'], 1],
    ['What must list items have for stable rendering?', ['id', 'key', 'ref', 'name'], 1],
    ['Props are...', ['Mutable by the child', 'Read-only inputs', 'Global state', 'CSS classes'], 1],
  ],
  Python: [
    ['Which structure is immutable?', ['list', 'dict', 'tuple', 'set'], 2],
    ['What does len("abc") return?', ['2', '3', '4', 'error'], 1],
    ['Which keyword defines a function?', ['func', 'def', 'function', 'lambda only'], 1],
  ],
  SQL: [
    ['Which clause filters rows?', ['ORDER BY', 'GROUP BY', 'WHERE', 'LIMIT'], 2],
    ['Which JOIN returns only matching rows?', ['LEFT', 'INNER', 'FULL', 'CROSS'], 1],
    ['Which function counts rows?', ['SUM', 'COUNT', 'TOTAL', 'ROWS'], 1],
  ],
  Git: [
    ['Which command creates a new branch and switches to it?', ['git branch -d', 'git checkout -b', 'git merge', 'git stash'], 1],
    ['Which command uploads commits to a remote?', ['git pull', 'git fetch', 'git push', 'git clone'], 2],
    ['What does git status show?', ['Remote URL', 'Working tree state', 'Commit history', 'Tags'], 1],
  ],
  CSS: [
    ['Which property makes a flex container?', ['display: flex', 'position: flex', 'float: flex', 'flex: container'], 0],
    ['Which unit is relative to the root font size?', ['px', 'em', 'rem', 'pt'], 2],
    ['Which selector targets an id?', ['.box', '#box', '*box', '&box'], 1],
  ],
};

export const INTERVIEW = {
  default: [
    'Tell me about a project you are proud of and your role in it.',
    'Describe a bug that was hard to fix. How did you find the cause?',
    'How do you keep learning new technologies?',
  ],
  'Frontend Developer': ['Explain the virtual DOM and why React uses it.', 'How would you make a page accessible and fast?'],
  'Backend Developer': ['How do you design a REST API for pagination and errors?', 'Explain indexing and when it hurts performance.'],
  'Data Scientist': ['How do you detect and handle overfitting?', 'Explain precision vs recall with an example.'],
  'DevOps Engineer': ['Walk me through a CI/CD pipeline you would design.', 'How do you roll back a bad deployment?'],
};

export const MENTORS = [
  { name: 'Ayesha Khan', role: 'Senior Frontend Engineer', tags: ['React', 'TypeScript'] },
  { name: 'Hassan Raza', role: 'Data Science Lead', tags: ['Python', 'Machine Learning'] },
  { name: 'Sara Malik', role: 'DevOps Architect', tags: ['AWS', 'Kubernetes'] },
  { name: 'Bilal Ahmed', role: 'Product Designer', tags: ['Figma', 'User Research'] },
];

const COMPANIES = ['Systems Ltd', '10Pearls', 'Arbisoft', 'Netsol', 'Remote startup', 'Folio3'];
const CITIES = ['Islamabad', 'Lahore', 'Karachi', 'Remote'];
export const JOBS = CAREERS.flatMap((car, i) =>
  [0, 1].map((k) => ({
    id: `${i}-${k}`,
    title: `${k ? 'Senior ' : 'Junior '}${car.name}`,
    company: COMPANIES[(i + k * 2) % COMPANIES.length],
    city: CITIES[(i + k) % CITIES.length],
    skills: car.skills.slice(0, 5 + k),
  }))
);
