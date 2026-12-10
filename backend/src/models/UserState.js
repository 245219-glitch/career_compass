const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// Table `cc_user_state`: everything a student saves in the app (skills, target career, quiz scores, projects) as JSON text.
const UserState = sequelize.define('UserState', {
  userId: { type: DataTypes.INTEGER, primaryKey: true, field: 'user_id' },
  state: { type: DataTypes.TEXT('long'), allowNull: false },
  updatedAt: { type: DataTypes.DATE, field: 'updated_at' },
}, { tableName: 'cc_user_state' });

module.exports = UserState;
