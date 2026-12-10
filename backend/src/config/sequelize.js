// Sequelize (ORM) connection. Models live in src/models; the tables themselves are created by db/*.sql.
const { Sequelize } = require('sequelize');
const env = require('./env');

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  dialect: 'mysql',
  logging: false,
  define: { timestamps: false },
  pool: { max: 5, min: 0, idle: 10000 },
});

module.exports = sequelize;
