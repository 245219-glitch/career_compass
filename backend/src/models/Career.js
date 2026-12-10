const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// Table `cc_careers`: the career catalog managed by administrators. skills and salaries are stored as JSON text.
const Career = sequelize.define('Career', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  icon: { type: DataTypes.STRING(12), allowNull: false, defaultValue: '⭐' },
  skills: { type: DataTypes.TEXT, allowNull: false },
  salaryPkr: { type: DataTypes.STRING(60), field: 'salary_pkr', defaultValue: '[80,180,350]' },
  salaryUsd: { type: DataTypes.STRING(60), field: 'salary_usd', defaultValue: '[45,85,130]' },
  demandPk: { type: DataTypes.INTEGER, field: 'demand_pk', defaultValue: 50 },
  demandGlobal: { type: DataTypes.INTEGER, field: 'demand_global', defaultValue: 50 },
  createdAt: { type: DataTypes.DATE, field: 'created_at' },
}, { tableName: 'cc_careers' });

module.exports = Career;
