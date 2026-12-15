# CareerCompass

Full stack web application (CS-301L Full Stack Development, Air University Kamra).

**React + Vite** frontend, **Node.js / Express** backend, **MySQL** database through the **Sequelize ORM**.

Two portals: **Student Portal** (sign up / log in) and **Admin Portal** (administrators only).

```text
careercompass/
|-- frontend/                  React application (own package.json, .env.example)
|   |-- public/                favicon
|   `-- src/
|       |-- assets/            images, icons, fonts
|       |-- components/        reusable UI: public/ (navbar, footer, hero), auth/ (log-in card), common/ (Pagination, SortHeader)
|       |-- pages/             page-level components (public/ = Home, About, Features; Admin; Dashboard ...)
|       |-- hooks/             useDebounce, usePagedList
|       |-- services/          api.js (fetch wrapper), authService.js, adminService.js
|       |-- constants/         messages.js, routes.js, adminSections.js
|       |-- context/ data/ utils/ styles/ portfolio/
|       |-- App.jsx  main.jsx
`-- backend/                   Express API (own package.json, .env.example)
    |-- db/                    schema.sql, schema.cca.sql, seed.json, CareerCompass_CCA_database.sql
    |-- test/                  api.test.js (node:test)
    `-- src/
        |-- config/            env.js, database.js (mysql2), sequelize.js
        |-- models/            Sequelize models + relationships (index.js)
        |-- routes/             URL -> controller (auth, authx, cc, admin)
        |-- controllers/       request / response handling
        |-- services/          business logic (seed, tokens, GitHub, LinkedIn, mail, audit)
        |-- middleware/        auth, rate limit, security headers/CORS, error handler
        |-- validators/        request validation rules
        |-- utils/             password, session, pagination, response helpers
        |-- folio/             embedded Folio Studio portfolio maker
        |-- app.js  server.js
```

## Run (Windows + XAMPP)

1. Start **MySQL** in XAMPP (user `root`, empty password).
2. Copy `backend/.env.example` to `backend/.env` and set at least `ADMIN_EMAIL` and `ADMIN_PASSWORD` (your own values; `.env` is never committed). Set `DB_PASSWORD` too if your MySQL has one.
3. `npm run install:all` (once).
4. Development (two terminals): `npm run dev:backend` (http://localhost:5000) and `npm run dev:frontend` (http://localhost:5173).

   Production-style (one server): `npm run app`, then open http://localhost:5000.
5. Tests: `npm test` (needs MySQL; uses its own test database).

The server creates the databases, tables, career catalog and quiz bank on first start, and creates the administrator from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

**There are no built-in or demo accounts.** Students sign up at the Student Portal; the administrator logs in at **Portal > Admin Portal**.

## Portals

- **Student Portal** (`/#/student`): log in or sign up. Administrator accounts are refused here.
- **Admin Portal** (`/#/admin`): log in only. Student accounts are refused. The check is made by the server, and every `/api/admin/*` route requires the admin role.
- Public pages: Home, About, Features (navbar), plus the light / dark switch.

## Pagination and sorting (server side, Sequelize)

`GET /api/admin/{users|careers|questions|mentor-requests|log}?page=1&limit=10&sortBy=name&order=asc&q=text`

returns `{ data, pagination: { page, limit, totalRecords, totalPages }, sort }`. Allowed sort columns are whitelisted per resource; the React tables use `usePagedList`, `Pagination` and `SortHeader`.

## AI features (Groq)

Add your key to `backend/.env` (never to the frontend, never to Git):

```env
GROQ_API_KEY=your_key_here
GROQ_MODEL=openai/gpt-oss-120b
```

Restart the backend. The server calls the Groq API and the pages show the answers:

- **Skill Gap**: pick a career or type any domain; the AI lists the skills it needs.
- **Market & Salary**: demand in Pakistan and worldwide, trend and salary ranges (junior / mid / senior), merged in one page.
- **Roadmap**: a step-by-step plan for the months you choose, built around the skills you already have; saved to your account.

Answers are AI estimates, not official statistics. They are cached on the server for 12 hours, and each user may make 30 AI requests per 10 minutes. If the key is missing the pages say so and fall back to the saved catalog data.

## Live updates

The browser keeps one Server-Sent Events connection (`GET /api/events`). When data changes (a sign-up, a career edit, a mentor request or approval ...) the server sends a small message with the topic name and the open pages reload that data at once, without a refresh.

Administrator topics are never sent to students.

## Repository quality (shown on the Repo Quality page)

A repository scores 1 point for each of: description, topics, license, pushed in the last 12 months, website/demo link, at least one star or fork (6 points = 100%).

## Troubleshooting

- **Cannot connect to the database**: make sure MySQL is running in XAMPP and that `DB_PASSWORD` in `backend/.env` matches your MySQL password.
- **Port already in use**: close the other program using port 5000 or 5173, or change the port in `backend/.env` / `frontend/vite.config.js`.
- **AI pages show saved data only**: `GROQ_API_KEY` is missing in `backend/.env`; add it and restart the backend.
- **Admin cannot log in**: check `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then restart the backend.

## Git workflow

See `docs/GIT_WORKFLOW.md`.
