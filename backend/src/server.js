// Starts the CareerCompass API:  npm start   (from the backend folder)
const env = require('./config/env'); // loads backend/.env first
const app = require('./app');
const { initDatabase, db } = require('./config/database');
const { sequelize } = require('./models');
const folio = require('./folio');
const { seedCatalog, ensureAdmin } = require('./services/seedService');

(async () => {
  try {
    await initDatabase();                 // creates the database and tables from db/*.sql
    await sequelize.authenticate();       // Sequelize (ORM) connection
    console.log(`\u2714 MySQL connected (${env.db.name})`);
    await folio.init();
    await seedCatalog();
    await ensureAdmin();
    await db.query('DELETE FROM sessions WHERE expires_at < NOW()');
    setInterval(() => db.query('DELETE FROM sessions WHERE expires_at < NOW()').catch(() => {}), 3600e3).unref();
    app.listen(env.port, () => console.log(`\u2714 CareerCompass API running at http://localhost:${env.port}`));
  } catch (e) {
    console.error('\u2718 Could not start: ' + e.message + '\n  Check MySQL is running and DB_USER / DB_PASSWORD in backend/.env are correct.');
    process.exit(1);
  }
})();
