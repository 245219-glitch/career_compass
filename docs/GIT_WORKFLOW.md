# Working together on GitHub

First time: `git clone <repo-url>`, then `npm run install:all` and create your own `backend/.env` (copy `backend/.env.example`).

Every task:
```
git checkout main
git pull origin main
git checkout -b feature/short-name
# ... edit files ...
git add .
git commit -m "Short description of the change"
git push -u origin feature/short-name
```
Open a Pull Request on GitHub, ask a teammate to review, then merge. Teammates update with `git checkout main && git pull origin main`.
Never commit `.env` files or real keys (only `.env.example`).
