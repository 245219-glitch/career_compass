const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// Table `sessions`: login sessions (only the sha256 hash of the cookie token is stored).
const Session = sequelize.define('Session', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  tokenHash: { type: DataTypes.STRING(64), allowNull: false, field: 'token_hash' },
  expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
  createdAt: { type: DataTypes.DATE, field: 'created_at' },
}, { tableName: 'sessions' });

module.exports = Session;
