const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// Table `users` (created by db/schema.sql). Attribute names are camelCase, `field` is the real column.
const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(60), allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING(200), allowNull: false, field: 'password_hash' },
  username: { type: DataTypes.STRING(30) },
  emailVerified: { type: DataTypes.INTEGER, field: 'email_verified', defaultValue: 0 },
  role: { type: DataTypes.STRING(10), defaultValue: 'user' }, // user = student | admin
  authProvider: { type: DataTypes.STRING(20), field: 'auth_provider' },
  isActive: { type: DataTypes.INTEGER, field: 'is_active', defaultValue: 1 },
  lastLogin: { type: DataTypes.DATE, field: 'last_login' },
  createdAt: { type: DataTypes.DATE, field: 'created_at' },
}, { tableName: 'users' });

module.exports = User;
