# CareerCompass (CCA edition)

Full-stack web application for the Full Stack Development Complex Computing Activity (CS301L, Fall 2026).
React + Vite front end, Node.js/Express back end, MySQL database, role-based authentication, a working admin panel and external API integrations.
All CareerCompass features are kept. Taken from the SkillPath project: the style and 11 themes, the login page, the Portfolio Maker (Folio Studio) and the Resume Maker (6 templates, PDF and HTML export).

## Run (Windows + XAMPP)
1. Start **MySQL** in XAMPP (user `root`, empty password). If it has a password, copy `server/.env.example` to `server/.env` and set `DB_PASSWORD`.
2. In this folder: `npm run install:all` (once), then `npm run app`, and open **http://localhost:5000** (or double-click `start.bat`).
3. Development with hot reload: `npm run server` and `npm run dev` (http://localhost:5173), or `start-dev.bat`.
4. Tests: `npm test` (needs MySQL; starts its own server and a separate test database).

The server creates everything on first start: databases `careercompass_db` and `folio_studio_db`, all tables, the career and quiz catalog, and two demo accounts.
Database script for phpMyAdmin: `server/db/CareerCompass_CCA_database.sql` (also `schema.sql`, `schema.cca.sql`, `server/folio/folio_studio_db.sql`).

| Demo account | Email | Password |
|---|---|---|
| **Administrator (Coco)** | `coco@example.com` | `Coco@12345` |
| Student | `student@example.com` | `Student@12345` |

They are created when `NODE_ENV` is not `production`. Change or delete them before real use. Any valid email address can be used for new accounts; an administrator can create more students or administrators in the console, and `ADMIN_EMAIL` in `server/.env` makes one registered email an administrator.

## Administrator and student
The administrator is a separate role, not a student. Coco logs in to a separate **Administrator console** (no student tools) with full control: dashboard, users (create, edit, reset password, enable or disable, delete, view their data, clear their data, make admin), careers, quiz questions, mentorship requests, portfolios, activity log and own password. Students never see the console and the server rejects their calls to `/api/admin/*`.

## GitHub and LinkedIn
- **GitHub:** paste `https://github.com/username` or a username. The server loads the profile and **all public repositories** (up to 500) with search, language filter, sorting, stars, topics and links, and can add repositories as projects (they then appear in Portfolio Maker and Resume Maker). Put `GITHUB_TOKEN=...` in `server/.env` to raise GitHub's limit from 60 to 5000 requests per hour.
- **LinkedIn:** LinkedIn does not allow programs to read a profile or its posts from a link, and it blocks servers. So there are two honest options: (1) paste profile and post links, and the server shows whatever LinkedIn publishes for each link (title, text, image, video) and says when LinkedIn blocked it; (2) select the CSV files from LinkedIn's own "Get a copy of your data" export to see the full profile, experience, education, skills, certifications and **all posts with their images, videos and links**.

## Architecture
```
React SPA (Vite)  --fetch /api/* (cookie + X-CareerCompass header)-->  Express server  --mysql2-->  MySQL
   |                                                                       |  careercompass_db: users, sessions, auth_tokens, activity_log,
   |  iframe /folio-app, /p/<name>                                         |    cc_user_state, cc_careers, cc_questions, cc_mentor_requests
   +-------------------- Folio Studio (embedded, own DB) ------------------+  folio_studio_db: portfolios, skills, projects, posts, messages ...
                                                                           +--> GitHub REST API, LinkedIn link previews (Folio), optional OAuth / SMTP
```
- `src/`: React app. `src/portfolio/` is the SkillPath Portfolio Builder; `src/context/AppContext.jsx` loads and auto-saves the user's data through the API.
- `server/server.js`: security headers, rate limits, scrypt passwords, cookie sessions, CSRF header, auth routes. `routes/cc.js` (catalog, saved data, mentor requests), `routes/admin.js` (admin API), `routes/authx.js` (verify email, reset password, OAuth), `folio/` (portfolio maker API).

## What the CCA asks for, and where it is
See `docs/CCA_REQUIREMENTS.md` (requirement-by-requirement map, test plan and known limits).
