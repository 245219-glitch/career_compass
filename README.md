# CareerCompass

Full stack web application (CS-301L Full Stack Development, Air University Kamra).
**React + Vite** frontend, **Node.js / Express** backend, **MySQL** database through the **Sequelize ORM**.
Two portals: **Student Portal** (sign up / log in) and **Admin Portal** (administrators only).

```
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
        |-- routes/            URL -> controller (auth, authx, cc, admin)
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

## Git workflow
See `docs/GIT_WORKFLOW.md`.
