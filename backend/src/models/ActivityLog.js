const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// Table `activity_log`: audit trail of sign-ups, logins and administrator actions.
const ActivityLog = sequelize.define('ActivityLog', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, field: 'user_id' },
  action: { type: DataTypes.STRING(40), allowNull: false },
  detail: { type: DataTypes.STRING(250), allowNull: false, defaultValue: '' },
  createdAt: { type: DataTypes.DATE, field: 'created_at' },
}, { tableName: 'activity_log' });

module.exports = ActivityLog;
