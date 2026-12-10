const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// Table `cc_questions`: the skill quiz bank. options is a JSON array, answer is the index of the correct option.
const Question = sequelize.define('Question', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  skill: { type: DataTypes.STRING(60), allowNull: false },
  question: { type: DataTypes.STRING(300), allowNull: false },
  options: { type: DataTypes.TEXT, allowNull: false },
  answer: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'cc_questions' });

module.exports = Question;
