# CCA requirements map

| CCA requirement | Marks | Where it is implemented |
|---|---|---|
| Problem definition, users, features, admin needs, technology justification | 3 | Report (write from this map). Users: students/job seekers (`user`) and administrators (`admin`). |
| React.js SPA: reusable components, hooks, navigation, forms, validation, search, filtering | 4 | `src/` : `components/ui.jsx`, `pages/*`, `useState/useEffect/useMemo/useCallback`, context state, validated login form (`components/AuthPage.jsx`), search/filter in Admin > Users, responsive layout (`styles/responsive.css`) |
| Backend: business logic, APIs, validation, error handling | 4 | `backend/src/` (routes, controllers, services, middleware, validators). Input validation on every route, JSON error format `{errors: [...]}`, central error handler, rate limits |
| Database design and integration (multiple databases allowed) | 3 | `careercompass_db` (`db/schema.sql`, `db/schema.cca.sql`: users, sessions, auth_tokens, activity_log, cc_user_state, cc_careers, cc_questions, cc_mentor_requests; foreign keys with ON DELETE CASCADE) and `folio_studio_db` (`folio/folio_studio_db.sql`). Parameterised queries everywhere |
| Authentication, authorization, security | 2 | Sign-up/login with scrypt hashes, httpOnly SameSite cookie sessions (hash stored), roles `user`/`admin`, `requireAuth` and `requireAdmin` on the server, disabled accounts are signed out, rate limits and brute-force lock, CSRF custom header, email verification and password reset, security headers |
| Admin panel with real management | 3 | Separate **Administrator console** (role `admin`, enforced by `/api/admin/*`; admins are not students): dashboard statistics, users (create, edit, reset password, make admin/student, disable, delete, view and clear their data), careers (add, edit, delete), quiz questions, mentorship requests (approve, decline), published portfolios (list, delete), activity log, own password |
| External services / integrations | 1 | GitHub REST API read by the server (profile and all repositories, repo quality check, optional GITHUB_TOKEN; Folio GitHub sync), LinkedIn link previews (Open Graph) and LinkedIn data-export import, optional GitHub/Google OAuth sign-in, optional SMTP email |
| Testing, documentation, collaboration, viva | 5 | `backend/test/api.test.js` (10 automated tests: security, auth, per-user data, seeded catalog, authorization, admin CRUD, full user control, demo accounts, mentorship, GitHub/LinkedIn input checks), manual checklist below, this document and the README |

## Manual test checklist
1. Sign up with a weak password: rejected. Sign up correctly: you are logged in. Log out and log in again.
2. Sign up a student at **Portal > Student Portal**: no admin tools. Calling `/api/admin/stats` returns 403. The same account is refused at the Admin Portal.
3. Log in at **Portal > Admin Portal** with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `backend/.env`: the Administrator console opens. Check every section. Add a career, then open Skills to Career as a user: it appears.
4. Disable a user in Admin > Users: that user is signed out and cannot log in.
5. Choose skills and a target career, log out, log in: the data is still there (saved in MySQL).
6. Portfolio Maker: fill the tabs, Publish with a PIN, open `/p/<name>`, then check Admin > Portfolios.
7. Community: request a mentor, then approve it in Admin > Mentorship.
8. Resume Maker: pick a template, fill the tabs, Download PDF.
9. GitHub & LinkedIn: load a GitHub link (all repos shown), add repos as projects, load LinkedIn CSV files from a data export.
10. Switch themes with the palette button (also on the login page).

## Known limits (be ready to say these in the viva)
- LinkedIn cannot be read automatically from a link (LinkedIn blocks it); the data-export import is the reliable way to show all posts.
- Not run against a real MySQL here: the tests and the whole app should be run once on your machine before submitting.
- Email sending, GitHub/Google sign-in and live LinkedIn previews need your own SMTP / OAuth keys; without them the app uses development mode (links printed in the console).
- Salary, market demand and job data are sample values, and interview feedback and project review are rule-based, as in the original CareerCompass.
- Rate limits are kept in server memory (fine for one server).
