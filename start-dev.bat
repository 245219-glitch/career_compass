@echo off
REM Development: server (5000) + React dev server with hot reload (5173). Start MySQL (XAMPP) first.
start "CareerCompass server" cmd /k npm run server
start "CareerCompass app (dev)" cmd /k npm run dev
