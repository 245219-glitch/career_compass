// Loads every model and declares the relationships between them (these mirror the FOREIGN KEYs in db/*.sql).
const sequelize = require('../config/sequelize');
const User = require('./User');
const Career = require('./Career');
const Question = require('./Question');
const MentorRequest = require('./MentorRequest');
const UserState = require('./UserState');
const ActivityLog = require('./ActivityLog');
const Session = require('./Session');

User.hasMany(MentorRequest, { foreignKey: 'userId', as: 'mentorRequests', onDelete: 'CASCADE' });
MentorRequest.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasOne(UserState, { foreignKey: 'userId', as: 'savedState', onDelete: 'CASCADE' });
UserState.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(ActivityLog, { foreignKey: 'userId', as: 'activity' });
ActivityLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Session, { foreignKey: 'userId', as: 'sessions', onDelete: 'CASCADE' });
Session.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = { sequelize, User, Career, Question, MentorRequest, UserState, ActivityLog, Session };
