const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// Table `cc_mentor_requests`: a student asks a mentor; an administrator approves or declines. Unique per (user, mentor).
const MentorRequest = sequelize.define('MentorRequest', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  mentor: { type: DataTypes.STRING(80), allowNull: false },
  status: { type: DataTypes.STRING(10), defaultValue: 'pending' }, // pending | approved | declined
  createdAt: { type: DataTypes.DATE, field: 'created_at' },
}, { tableName: 'cc_mentor_requests' });

module.exports = MentorRequest;
