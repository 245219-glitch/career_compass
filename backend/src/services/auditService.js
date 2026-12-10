// Writes the audit trail (activity_log). Never lets a logging problem break a request.
const { ActivityLog } = require('../models');

async function audit(userId, action, detail) {
  try { await ActivityLog.create({ userId: userId || null, action, detail: String(detail || '').slice(0, 250) }); }
  catch (e) { /* the log table is optional */ }
}

module.exports = { audit };
